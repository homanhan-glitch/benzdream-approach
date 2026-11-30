#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
BenzDream 계약·재고 파이프라인 v1  (2026-08-18)

커미션넘버 단위 상태 전이로 일자별·차종별·트림별 계약/소진을 산출한다.

  python3 parse_contracts.py <xlsx> [<xlsx> ...]     # 신규 파일 반영 (append)
  python3 parse_contracts.py --bootstrap <dir>       # 폴더 전체로 처음부터 재구축

산출물
  pipeline/contracts_state.json.gz  전일 차량 스냅샷 (diff 계산용, 1개만 유지)
  pipeline/contracts_daily.json     일자별 집계 (append-only, 절대 rebuild 금지)
  contracts_web.json                웹 대시보드용 경량 데이터

핵심 정의
  모터원 신규계약 : 전국재고/미배정 → 가계약 체결·계약 확정·결제 완료
  타 파트너 소진  : 전국재고/미배정 VIN 이 파일에서 사라짐 (타 딜러 계약분)
  출고 완료       : 모터원 계약 상태 VIN 이 사라짐
  신규 입고       : 이전 스냅샷에 없던 VIN (본사 재고 오픈)
  ※ 배정 완료(전시차·위탁)는 고객 계약이 아니므로 계약에서 제외
"""
import pandas as pd, json, gzip, os, re, sys, glob, warnings
from collections import defaultdict, Counter
from vehicle_identity import commission_id, normalize_interior_color
from datetime import datetime, date, timedelta
warnings.filterwarnings('ignore')

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
STATE = os.path.join(HERE, 'contracts_state.json.gz')
DAILY = os.path.join(HERE, 'contracts_daily.json')
WEB   = os.path.join(ROOT, 'contracts_web.json')

CONTRACT = {'가계약 체결', '계약 확정', '결제 완료'}
CAT_ORDER = ['A클래스','CLA','C클래스','E클래스','CLE','S클래스','AMG GT·SL',
             'GLA·GLB','GLC','GLE','GLS','G클래스','전동화 EQ','Maybach','기타']

def period_key(d, kind):
    y, m, dd = map(int, d.split('-'))
    dt = date(y, m, dd)
    if kind == 'week':
        monday = dt - timedelta(days=dt.weekday())
        return monday.isoformat()
    return f'{y:04d}-{m:02d}-01'

def categorize(m):
    m = str(m)
    if 'Maybach' in m or 'MAYBACH' in m: return 'Maybach'
    if m.startswith('EQ') or re.search(r'\bEQ[ABES]\b', m): return '전동화 EQ'
    if 'GLS' in m: return 'GLS'
    if 'GLE' in m: return 'GLE'
    if 'GLC' in m: return 'GLC'
    if 'GLA' in m or 'GLB' in m: return 'GLA·GLB'
    if 'AMG G 63' in m or 'G 580' in m or m.startswith('G '): return 'G클래스'
    if 'AMG SL' in m or m.startswith('SL ') or 'AMG GT' in m: return 'AMG GT·SL'
    if m.startswith('S ') or 'AMG S ' in m: return 'S클래스'
    if 'CLE' in m: return 'CLE'
    if m.startswith('E ') or 'AMG E ' in m: return 'E클래스'
    if 'CLA' in m: return 'CLA'
    if m.startswith('C ') or 'AMG C ' in m: return 'C클래스'
    if m.startswith('A ') or 'AMG A ' in m: return 'A클래스'
    return '기타'

def clean_int_color(s):
    s = normalize_interior_color(s)
    for p in ['MAYBACH 익스클루시브 나파 가죽,','MANUFAKTUR 익스클루시브 나파 가죽,',
              'MANUFAKTUR 나파 가죽,','AMG 나파 가죽,','나파 가죽,','아티코 인조 가죽,',
              '아티코 가죽 / 마이크로컷 마이크로파이버 ','아티코 가죽/다이나미카 ',
              '아티코 가죽,','가죽,']:
        if s.startswith(p):
            s = s[len(p):].strip()
            if p == '아티코 가죽/다이나미카 ': s = '다이나미카 ' + s
            break
    return s.strip(' ,') or '기타'

def pdd_month(v):
    if pd.isna(v): return None
    try: return pd.to_datetime(v).strftime('%Y-%m')
    except Exception: return None

def date_of(path):
    m = re.search(r'(20\d{2})[-_.]?(\d{2})[-_.]?(\d{2})', os.path.basename(path))
    return f'{m.group(1)}-{m.group(2)}-{m.group(3)}' if m else None

def load(path, identity="commission"):
    """xlsx → {commission: [state, grp, sr, model, cat, ext, intr, itype, pddm]}"""
    df = pd.read_excel(path, sheet_name='allocation')
    df.columns = [str(c).replace('\n', ' ').strip() for c in df.columns]
    column = '커미션 번호' if identity == 'commission' else '차대 번호'
    if column not in df:
        raise ValueError(f'Missing identity column: {column}')
    keys = df[column].map(commission_id)
    if keys.isna().any() or keys.duplicated().any():
        raise ValueError(f'{column}: missing={keys.isna().sum()}, duplicate={keys.duplicated().sum()}')
    if not len(df):
        raise ValueError('Empty allocation sheet')
    out = {}
    for r in df.itertuples(index=False):
        g = lambda c, d='': getattr(r, c, d)
        d_ = dict(zip(df.columns, r))
        model = str(d_.get('모델명', '')).strip()
        out[commission_id(d_[column])] = [
            d_.get('판매 상태') if pd.notna(d_.get('판매 상태')) else '미확인',
            d_.get('재고구분') if pd.notna(d_.get('재고구분')) else '미확인',
            (d_.get('배정 전시장') if pd.notna(d_.get('배정 전시장')) else ''),
            model, categorize(model),
            (str(d_.get('외장 색상')).strip() if pd.notna(d_.get('외장 색상')) else '기타'),
            clean_int_color(d_.get('내장 색상')) if pd.notna(d_.get('내장 색상')) else '기타',
            d_.get('재고 유형') if pd.notna(d_.get('재고 유형')) else '미확인',
            pdd_month(d_.get('차량 출고 가능일(PDD)')),
            (str(d_.get('모델 연도')).strip().removesuffix('.0')
             if pd.notna(d_.get('모델 연도')) else None),
        ]
    return out

def migrate_identity(previous, source_files):
    """Rekey only with explicit VIN/commission pairs; preserve prior state values."""
    mapping = {}
    for path in source_files:
        df = pd.read_excel(path, sheet_name='allocation')
        df.columns = [str(c).replace('\n', ' ').strip() for c in df.columns]
        if not {'차대 번호', '커미션 번호'} <= set(df.columns):
            raise ValueError('Identity source lacks VIN/commission columns')
        for vin, com in zip(df['차대 번호'], df['커미션 번호']):
            vin, com = commission_id(vin), commission_id(com)
            if vin not in previous or not com:
                continue
            if vin in mapping and mapping[vin] != com:
                raise ValueError('Conflicting VIN/commission mapping')
            mapping[vin] = com
    missing = set(previous) - set(mapping)
    if missing:
        raise ValueError(f'Previous snapshot has {len(missing)} unmapped vehicles; provide prior original with --identity-source. No data written.')
    if len(set(mapping.values())) != len(previous):
        raise ValueError('Multiple previous vehicles share a commission number')
    return {mapping[vin]: row for vin, row in previous.items()}


S_STATE, S_GRP, S_SR, S_MODEL, S_CAT, S_EXT, S_INT, S_ITYPE, S_PDD = range(9)

def diff(prev, cur, d, pd_):
    """전일→금일 이벤트 산출"""
    agg = defaultdict(Counter)
    srd = Counter(); srm = Counter(); cdem = defaultdict(Counter)
    for vin, r in cur.items():
        p = prev.get(vin)
        k = f'{r[S_CAT]}|{r[S_MODEL]}'
        now_c = r[S_STATE] in CONTRACT
        pre = r[S_ITYPE] == '예정 물량'
        if p is None:
            incoming = ('pre_new_stock' if pre else
                        'new_stock' if r[S_ITYPE] == '입고 물량' else 'unclassified_new')
            agg[k][incoming] += 1
            if now_c:
                agg[k]['mo_new'] += 1
                if pre: agg[k]['pre_new'] += 1
                srd[r[S_SR] or '미지정'] += 1; srm[(r[S_SR] or '미지정', r[S_CAT])] += 1
                cdem[k][f'{r[S_EXT]}|{r[S_INT]}'] += 1
            continue
        was_c = p[S_STATE] in CONTRACT
        if not was_c and now_c:
            agg[k]['mo_new'] += 1
            if pre: agg[k]['pre_new'] += 1
            srd[r[S_SR] or '미지정'] += 1; srm[(r[S_SR] or '미지정', r[S_CAT])] += 1
            cdem[k][f'{r[S_EXT]}|{r[S_INT]}'] += 1
        elif was_c and not now_c:
            agg[k]['mo_cancel'] += 1
        elif was_c and now_c and p[S_STATE] == '가계약 체결' and r[S_STATE] in ('계약 확정', '결제 완료'):
            agg[k]['mo_confirm'] += 1
    for vin, p in prev.items():
        if vin in cur: continue
        k = f'{p[S_CAT]}|{p[S_MODEL]}'
        if p[S_STATE] in CONTRACT:
            agg[k]['mo_delivered'] += 1
        elif p[S_STATE] == '미배정' and p[S_ITYPE] == '입고 물량':
            agg[k]['nat_other'] += 1
            cdem[k][f'{p[S_EXT]}|{p[S_INT]}'] += 1
        else:
            agg[k]['other_out'] += 1
    gap = (date(*map(int, d.split('-'))) - date(*map(int, pd_.split('-')))).days
    sell = sum(1 for r in cur.values()
               if r[S_ITYPE] == '입고 물량' and r[S_STATE] == '미배정' and r[S_GRP] == '전국재고')
    return dict(
        gap=gap, prev=pd_, sell=sell,
        models={k: dict(v) for k, v in agg.items()},
        sr={k: v for k, v in srd.items()},
        sr_model={f'{a}|{b}': v for (a, b), v in srm.items()},
        color={k: dict(v) for k, v in cdem.items()},
    )

def snapshot_stock(cur):
    st = {}
    for r in cur.values():
        if not (r[S_ITYPE] == '입고 물량' and r[S_STATE] == '미배정' and r[S_GRP] == '전국재고'):
            continue
        k = f'{r[S_CAT]}|{r[S_MODEL]}'
        e = st.setdefault(k, dict(total=0, combos=Counter(), pdd=Counter()))
        e['total'] += 1; e['combos'][f'{r[S_EXT]}|{r[S_INT]}'] += 1
        if r[S_PDD]: e['pdd'][r[S_PDD]] += 1
    return {k: dict(total=v['total'], combos=dict(v['combos']), pdd=dict(v['pdd']))
            for k, v in st.items()}

def snapshot_pre(cur):
    """예정 물량(사전계약/버추얼빈) 현황 — 재고현황 파일에 뜬 pre-order 물량"""
    st = {}
    for r in cur.values():
        if r[S_ITYPE] != '예정 물량': continue
        k = f'{r[S_CAT]}|{r[S_MODEL]}'
        e = st.setdefault(k, dict(total=0, contracted=0, sr=Counter(), pdd=Counter()))
        e['total'] += 1
        if r[S_STATE] in CONTRACT:
            e['contracted'] += 1
            if r[S_SR]: e['sr'][r[S_SR]] += 1
        if r[S_PDD]: e['pdd'][r[S_PDD]] += 1
    return {k: dict(total=v['total'], contracted=v['contracted'],
                    avail=v['total'] - v['contracted'],
                    sr=dict(v['sr']), pdd=dict(v['pdd']))
            for k, v in sorted(st.items(), key=lambda x: -x[1]['total'])}


def snapshot_year_stock(cur):
    """Keep model years separate without guessing years in legacy snapshots."""
    result = {}
    for r in cur.values():
        if not (r[S_ITYPE] == '입고 물량' and r[S_STATE] == '미배정' and r[S_GRP] == '전국재고'):
            continue
        key = f'{r[S_CAT]}|{r[S_MODEL]}'
        year = r[9] if len(r) > 9 and r[9] else 'unknown'
        item = result.setdefault(key, {}).setdefault(year, dict(stock=0, combos={}))
        item['stock'] += 1
        combo = f'{r[S_EXT]}|{r[S_INT]}'
        item['combos'][combo] = item['combos'].get(combo, 0) + 1
    return result


def build_web(store, last_cur):
    daily = store['daily']
    dates = sorted(daily)
    ndays = sum(daily[d]['gap'] for d in dates) or 1
    stock = snapshot_stock(last_cur)
    keys = sorted(set(stock) | {k for d in dates for k in daily[d]['models']})

    rows, heat = [], {}
    for k in keys:
        cat, model = k.split('|', 1)
        a = Counter()
        for d in dates:
            m = daily[d]['models'].get(k)
            if not m: continue
            a.update(m)
            if m.get('mo_new') or m.get('nat_other'):
                heat.setdefault(k, {})[d] = [m.get('mo_new', 0), m.get('nat_other', 0)]
        st = stock.get(k, dict(total=0, combos={}, pdd={}))
        dem = a['mo_new'] + a['nat_other']
        vel = dem / ndays
        dos = st['total'] / vel if vel > 0.05 else None
        rows.append(dict(
            cat=cat, model=model, mo_new=a['mo_new'], mo_cancel=a['mo_cancel'],
            mo_confirm=a['mo_confirm'], mo_deliv=a['mo_delivered'], nat=a['nat_other'],
            new_stock=a['new_stock'], pre_new=a['pre_new'], stock=st['total'], pdd=st['pdd'],
            combos=dict(sorted(st['combos'].items(), key=lambda x: -x[1])),
            vel=round(vel, 2), dos=(round(dos, 1) if dos is not None and dos < 999 else None),
            share=(round(100 * a['mo_new'] / dem, 1) if dem else None)))

    sr_daily, sr_model, color_dem = defaultdict(dict), defaultdict(Counter), defaultdict(Counter)
    for d in dates:
        for sr, n in daily[d].get('sr', {}).items(): sr_daily[sr][d] = n
        for kk, n in daily[d].get('sr_model', {}).items():
            sr, c = kk.split('|', 1); sr_model[sr][c] += n
        for k, cc in daily[d].get('color', {}).items(): color_dem[k].update(cc)

    # ---- 주간/월간 집계 (데이터가 쌓일수록 유용해짐) ----
    FLOW = ['mo_new', 'mo_confirm', 'mo_cancel', 'mo_delivered', 'nat_other', 'new_stock', 'pre_new']
    periods = {'week': {}, 'month': {}}
    prev_sell = {'week': None, 'month': None}
    for d in dates:
        t = daily[d]
        sell = t['sell']
        for kind in ('week', 'month'):
            pk = period_key(d, kind)
            p = periods[kind].get(pk)
            if p is None:
                p = periods[kind][pk] = dict(
                    start=pk, days=[], ndays=0, sell_before=prev_sell[kind], sell_end=None,
                    cat_totals=Counter(), models=Counter(),
                    **{x: 0 for x in FLOW})
            p['days'].append(d)
            p['ndays'] += t['gap']
            p['sell_end'] = sell
            for x in FLOW:
                v = sum(m.get(x, 0) for m in t['models'].values())
                p[x] += v
            for k, m in t['models'].items():
                cat = k.split('|', 1)[0]
                p['cat_totals'][cat] += m.get('mo_new', 0)
                p['models'][k] += m.get('mo_new', 0) + m.get('nat_other', 0)
            prev_sell[kind] = sell

    def finalize_periods(kind):
        out = []
        for pk in sorted(periods[kind]):
            p = periods[kind][pk]
            top = sorted(p['models'].items(), key=lambda x: -x[1])[:8]
            sell_delta = (p['sell_end'] - p['sell_before']) if p['sell_before'] is not None else None
            out.append(dict(
                start=pk, end=p['days'][-1], days=p['days'], ndays=p['ndays'] or 1,
                sell_start=p['sell_before'], sell_end=p['sell_end'], sell_delta=sell_delta,
                cat_totals=dict(p['cat_totals']),
                top_models=[dict(cat=k.split('|', 1)[0], model=k.split('|', 1)[1], n=v) for k, v in top],
                **{x: p[x] for x in FLOW}))
        return out

    weekly = finalize_periods('week')
    monthly = finalize_periods('month')

    web = dict(
        generated_at=datetime.now().strftime('%Y-%m-%d %H:%M'),
        dates=dates, first=store.get('first', dates[0]), last=dates[-1],
        ndays=ndays, cat_order=CAT_ORDER, rows=rows, heat=heat,
        daily={d: dict(gap=daily[d]['gap'], sell=daily[d]['sell'],
                       **{x: sum(m.get(x, 0) for m in daily[d]['models'].values())
                          for x in ['mo_new','mo_confirm','mo_cancel','mo_delivered','nat_other','new_stock','pre_new']})
               for d in dates},
        sr_daily={k: v for k, v in sr_daily.items()},
        sr_model={k: dict(v) for k, v in sr_model.items()},
        color_dem={k: dict(v.most_common(14)) for k, v in color_dem.items()},
        mo_open=sum(1 for r in last_cur.values() if r[S_STATE] in CONTRACT),
        mo_by_sr=dict(Counter(r[S_SR] for r in last_cur.values()
                              if r[S_STATE] in CONTRACT and r[S_SR])),
        sellable_now=sum(v['total'] for v in stock.values()),
        year_stock=snapshot_year_stock(last_cur),
        pre=snapshot_pre(last_cur),
        pre_daily={d: sum(m.get('pre_new', 0) for m in daily[d]['models'].values()) for d in dates},
        weekly=weekly, monthly=monthly,
    )
    json.dump(web, open(WEB, 'w'), ensure_ascii=False, separators=(',', ':'))
    return web

def main():
    global STATE, DAILY, WEB
    private = os.environ.get('BENZDREAM_PRIVATE_DATA_DIR')
    if not private or os.path.commonpath([os.path.realpath(private), os.path.realpath(ROOT)]) == os.path.realpath(ROOT):
        raise ValueError('Legacy processing requires BENZDREAM_PRIVATE_DATA_DIR outside public repository')
    STATE = os.path.join(private, 'legacy', 'contracts_state.json.gz')
    DAILY = os.path.join(private, 'legacy', 'contracts_daily.json')
    WEB = os.path.join(private, 'web', 'contracts_web_legacy_20261022.json')

    args = sys.argv[1:]
    identity_sources = []
    while '--identity-source' in args:
        i = args.index('--identity-source')
        if i + 1 >= len(args):
            raise ValueError('--identity-source requires an original workbook')
        identity_sources.append(args[i + 1])
        del args[i:i + 2]
    if not args:
        print(__doc__); sys.exit(1)

    if args[0] == '--bootstrap':
        files = sorted(glob.glob(os.path.join(args[1], '*.xlsx')))
        store = dict(daily={}, first=None)
        prev = prev_d = None
    else:
        files = sorted(args, key=lambda f: date_of(f) or '')
        store = json.load(open(DAILY)) if os.path.exists(DAILY) else dict(daily={}, first=None)
        prev, prev_d = None, store.get('last_date')
        if os.path.exists(STATE):
            with gzip.open(STATE, 'rt', encoding='utf-8') as fh:
                s = json.load(fh); prev, prev_d = s['vins'], s['date']
            if s.get('identity_key', 'vin') != 'commission':
                prev = migrate_identity(prev, identity_sources)

    cur = None
    for f in files:
        d = date_of(f)
        if not d:
            print('  skip (날짜 없음):', os.path.basename(f)); continue
        if d in store['daily'] or (prev_d and d <= prev_d):
            print('  skip (이미 반영):', d); continue
        cur = load(f)
        if prev is None:
            store['first'] = d
            print(f'  기준 스냅샷 {d}  차량 {len(cur)}')
        else:
            store['daily'][d] = diff(prev, cur, d, prev_d)
            t = store['daily'][d]
            n = sum(m.get('mo_new', 0) for m in t['models'].values())
            o = sum(m.get('nat_other', 0) for m in t['models'].values())
            print(f'  {d}  판매가능 {t["sell"]:>5}  모터원 +{n:<3} 타파트너 {o:<4} (gap {t["gap"]}일)')
        prev, prev_d = cur, d

    if cur is None:
        print('반영할 신규 파일이 없습니다.'); 
        if os.path.exists(STATE) and os.path.exists(DAILY):
            cur = prev
            build_web(json.load(open(DAILY)), cur); print('웹 데이터만 재생성 완료.')
        return

    store['last_date'] = prev_d
    json.dump(store, open(DAILY, 'w'), ensure_ascii=False, separators=(',', ':'))
    with gzip.open(STATE, 'wt', encoding='utf-8') as fh:
        json.dump(dict(date=prev_d, identity_key="commission", vins=prev), fh, ensure_ascii=False, separators=(',', ':'))
    w = build_web(store, prev)
    print(f'\n완료: {w["first"]} ~ {w["last"]} · 영업일 {w["ndays"]}일 · 트림 {len(w["rows"])}개')
    print(f'      판매가능 {w["sellable_now"]:,}대 · 미출고 계약 {w["mo_open"]}건 · {w["mo_by_sr"]}')

if __name__ == '__main__':
    main()

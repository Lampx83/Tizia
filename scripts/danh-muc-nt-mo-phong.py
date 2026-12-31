#!/usr/bin/env python3
"""Danh mục 2 của Nhà thuốc thực hành: chuyển bảng "Theo tủ - ngăn" của nhà thuốc mô phỏng thật thành dữ liệu của trang.

  python3 -I scripts/danh-muc-nt-mo-phong.py <tệp.xlsx>
  → ghi public/js/scenarios/_data/tu-thuoc-catalog-2.js, in ra các dòng đã gộp, đã chuyển chỗ và dữ liệu cần người xem lại.

Quy tắc (thầy Lâm, 29/12/2026):
  · mỗi tên thuốc chỉ giữ một dòng (ưu tiên thuốc có số đăng ký, số đăng ký mới hơn, hạn dùng xa hơn);
  · giữ đúng tủ và ngăn thật, chỉ chuyển theo cột "Đề xuất chuyển đến" của chính bảng đó;
  · thuốc kiểm soát đặc biệt nằm ở tủ kiểm soát đặc biệt;
  · số đăng ký kiểu mới (12 số): số thứ 5 là 1 thì kê đơn, là 0 thì không kê đơn.
Ô nào bảng gốc để trống hoặc ghi không đọc được thì để trống, không điền thay.
"""
import sys, re, json, unicodedata, datetime, pathlib
import openpyxl

GOC = pathlib.Path(__file__).resolve().parent.parent
RA = GOC / 'public/js/scenarios/_data/tu-thuoc-catalog-2.js'
COT = ['stt', 'tu', 'ngan', 'the', 'nhom', 'ten', 'hc', 'sdk', 'rx', 'dang', 'qc', 'lo', 'hd', 'dvt', 'sl', 'nsx']

def sach(v):
    if v is None: return ''
    if isinstance(v, (datetime.datetime, datetime.date)): return v.strftime('%d/%m/%Y')
    if isinstance(v, float) and v.is_integer(): v = int(v)
    return re.sub(r'\s+', ' ', unicodedata.normalize('NFC', str(v))).strip()

def khong_dau(s):
    return unicodedata.normalize('NFD', s.lower().replace('đ', 'd')).encode('ascii', 'ignore').decode()

def khoa_ten(s): return re.sub(r'[^a-z0-9]+', '', khong_dau(s.replace('tuủbuhaler', 'turbuhaler')))
def khoa_sdk(s): return re.sub(r'[\s.]', '', s).upper()

def han(v):
    """Ngày hạn dùng đọc được chắc chắn thì trả dd/mm/yyyy hoặc mm/yyyy, không thì ''."""
    s = v.strip().replace('–', '-')
    if re.fullmatch(r'(0?[1-9]|1[0-2])20[1-3]\d', s): return f'{int(s[:-4]):02d}/{s[-4:]}'
    if re.fullmatch(r'\d{5,8}', s):
        s = s.zfill(8 if len(s) >= 7 else 6); s = f'{s[:2]}/{s[2:4]}/{s[4:]}'
    m = re.fullmatch(r'(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2}|\d{4})', s)
    if m:
        d, t, n = int(m[1]), int(m[2]), int(m[3]); n += 2000 if n < 100 else 0
        try: datetime.date(n, t, d)
        except ValueError: return ''
        return f'{d:02d}/{t:02d}/{n}' if 2010 <= n <= 2036 else ''
    if m := re.fullmatch(r'(\d{2})/(\d{2})', s): s = f'{m[1]}/20{m[2]}'
    m = re.fullmatch(r'(\d{1,2})[/.\-](\d{4})', s)
    return f'{int(m[1]):02d}/{m[2]}' if m and 1 <= int(m[1]) <= 12 and 2010 <= int(m[2]) <= 2036 else ''

def nam_han(h): return (h[-4:], h[-7:-5], h[:2]) if h else ('', '', '')

DV = r'(viên|vien|v|ống|ong|gói|goi|túi|lọ|chai|tuýp|miếng|cái|chiếc|que|lá|bút)'
CHUAN = {'vien': 'viên', 'v': 'viên', 'ong': 'ống', 'goi': 'gói', 'chiếc': 'cái'}
def dong_goi(qc, dang, dvt):
    """(đơn vị lớn, đơn vị nhỏ, số đơn vị nhỏ, cách ghi) từ ô "Quy cách đóng gói"; không đọc được thì None."""
    t = qc.lower().replace('hôp', 'hộp').replace('vì', 'vỉ').replace('chai thuỷ tinh', 'chai').replace('chai thủy tinh', 'chai').replace('chai nhựa', 'chai').replace('túi nhựa', 'túi')
    t = re.sub(r'[×*]', 'x', t); t = re.sub(r'(\d)\s*(vỉ|ống|viên|gói|lọ|chai|tuýp|túi)', r'\1 \2', t); t = re.sub(r'\s+', ' ', t)
    d, v = dang.lower(), dvt.lower()
    chuan = lambda u: CHUAN.get(u, u)
    t = re.sub(r'vỉ (xé|gài)', 'vỉ', t)
    if m := re.search(r'(\d+) chai x chai (\d+) viên', t): return ('hộp', 'viên', int(m[1]) * int(m[2]), f'Hộp {m[1]} lọ × {m[2]} viên')
    if m := re.search(r'gói (\d+) (lá|miếng)', t): return ('gói', m[2], int(m[1]), f'Gói {m[1]} {m[2]}')
    t = re.sub(r'(\d+)mg/\d+ml', '', t)
    m = re.search(r'(\d+) vỉ[^x\d]*x?\s*(\d+)\s*' + DV + r'?(?![a-zà-ỹ])', t)
    if m:
        a, b = int(m[1]), int(m[2]); u = chuan(m[3] or 'viên')
        if b >= 100 and b % a == 0: b //= a     # "10 vỉ x 120 viên": 120 là số viên cả hộp
        return ('hộp', u, a * b, f'Hộp {a} vỉ × {b} {u}')
    if v == 'gói' or 'bột' in d: t = re.sub(r'(\d+)g ?x ?[\d,.]+ ?g', r'\1 gói', t)
    m = re.search(r'(\d+) viên x (\d+) vỉ', t)
    if m: return ('hộp', 'viên', int(m[1]) * int(m[2]), f'Hộp {m[2]} vỉ × {m[1]} viên')
    m = re.search(r'(?:lọ|chai)[^\d]{0,4}(\d+)\s*viên', t) or (re.search(r'(\d+)\s*viên\s*/\s*lọ', t))
    if m:
        n, h = int(m[1]), 'hộp' in t; return ('hộp' if h else 'lọ', 'viên', n, f'{"Hộp 1 lọ" if h else "Lọ"} {n} viên')
    m = re.search(r'(?:1 ?lọ|lọ) ?/ ?(\d+) ?viên', t)
    if m: return ('lọ', 'viên', int(m[1]), f'Lọ {m[1]} viên')
    m = re.search(r'(\d+) (gói|ống|túi|tuýp|cái|chiếc|que|bút|lọ|chai)\b', t)
    if m and int(m[1]) > 1:
        u = chuan(m[2]); return ('hộp', u, int(m[1]), f'Hộp {m[1]} {u}')
    m = re.search(r'(\d+) viên', t)
    if m and not re.search(r'lọ|chai', t): return ('hộp', 'viên', int(m[1]), f'Hộp {m[1]} viên')
    for u in ('tuýp', 'lọ', 'chai', 'ống', 'bình xịt', 'cuộn'):
        if u in t or (u == 'tuýp' and 'tube' in t):
            tt = re.search(r'(\d+(?:[.,]\d+)?)\s*(ml|gam|gr|g|liều)(?![a-zà-ỹ])', t.split(u, 1)[-1]) or re.search(r'(\d+(?:[.,]\d+)?)\s*(ml|gam|gr|g|liều)(?![a-zà-ỹ])', t)
            co = f' {tt[1]} {"g" if tt[2] in ("gam", "gr") else tt[2]}' if tt else ''
            nho = {'bình xịt': 'bình', 'cuộn': 'cuộn'}.get(u, u)
            return ('hộp' if 'hộp' in t else nho, nho, 1, f'Hộp 1 {u}{co}' if 'hộp' in t else f'{u.capitalize()}{co}')
    for u in ('túi', 'gói'):
        if u in t: return (u, u, 1, u.capitalize() + (f' {m[1]} {m[2]}' if (m := re.search(r'(\d+) ?(ml|g)\b', t)) else ''))
    for u in ('tuýp', 'chai', 'lọ', 'ống', 'túi'):
        if u in v or u in d: return (u, u, 1, u.capitalize())
    return None

# Quyết định 3235/QĐ-BYT (78 dược chất bị cấm dùng trong một số ngành) và danh mục thuốc độc (TT 06/2017/TT-BYT): những chất có trong bảng này
CAM = r'metronidazol|tinidazol|secnidazol|ornidazol|chloramphenicol|cloramphenicol|ofloxacin|ciprofloxacin|norfloxacin|moxifloxacin|salbutamol|terbutalin|fenoterol|chlorpromazin|clorpromazin|colchicin|nifuroxazid'
def ksdb(d):
    h, dang = khong_dau(d['hc'] + ' ' + d['ten']), khong_dau(d['dang'] + ' ' + d['dvt'])
    ngoai = re.search(r'kem|gel|mo |mo$|boi', dang)
    if re.search(r'codein|tramadol', h): return 'Thuốc dạng phối hợp có chứa dược chất gây nghiện'
    if re.search(CAM, h): return 'Thuốc thuộc danh mục chất bị cấm sử dụng trong một số ngành, lĩnh vực'
    if not ngoai and re.search(r'testosteron', h): return 'Thuốc độc'
    if re.search(r'atropin|bupivacain|procain hydro', h) and d['tu'] == '2' and d['ngan'] in ('6', '7'): return 'Thuốc độc'
    return ''

# 30/12/2026 (thầy Lâm): sáu thuốc đặt âm đạo này dán thẻ "Phụ khoa"; bốn thuốc có metronidazol, cloramphenicol vẫn đứng ở tủ kiểm soát đặc biệt
PHU_KHOA = {'Canvey', 'Gynoternan', 'Menystin', 'Neo-penotran', 'Polygynax', 'Vigisup'}

# 31/12/2026 (thầy Lâm): bảng ghi Rx nhưng hộp thật không in "Thuốc kê đơn" → không kê đơn, đứng ở ngăn Mắt-Mũi-Tai của tủ không kê đơn.
# Osla: số đăng ký mới 893100929924 cũng có chữ số thứ năm là 0. New V. rohto hộp in "Rx Thuốc kê đơn" nên vẫn là kê đơn.
KHONG_KE_DON = {'Osla': ('3', '8')}

# 31/12/2026 (thầy Lâm): thuốc phải để tủ lạnh, không có trong bảng của trường. Điều kiện bảo quản chép theo nhãn hộp; chưa có số lô, hạn dùng nên để trống
THEM_LANH = [
    {'id': 'NT mô phỏng|Oculat', 'STT Buổi': 'NT mô phỏng', 'Tên hoạt chất': 'Oculat', 'Tên biệt dược': 'Oculat', 'Hoạt chất, hàm lượng/nồng độ': 'Latanoprost 0,005% (0,125mg/2,5ml)', 'Nhóm dược lý': 'Mắt',
     'Dạng bào chế': 'Dung dịch nhỏ mắt', 'Nơi sản xuất': 'Remington Pharmaceutical Industries (Pvt.) Ltd., Pakistan', 'Số đăng ký': 'VN-19524-15', 'Rx/OTC': 'Rx', 'Tủ': '2', 'Ngăn': '6', 'Thẻ': 'Mắt-Mũi-Tai',
     'Quy cách': 'Hộp 1 lọ 2,5 ml', 'Đóng gói': 'hộp|lọ|1', 'Điều kiện bảo quản': 'Tủ lạnh 2–8°C, không để đông lạnh, tránh ánh sáng. Sau khi mở nắp: dưới 30°C, dùng trong 4 tuần'},
    {'id': 'NT mô phỏng|Gynoflor', 'STT Buổi': 'NT mô phỏng', 'Tên hoạt chất': 'Gynoflor', 'Tên biệt dược': 'Gynoflor', 'Hoạt chất, hàm lượng/nồng độ': 'Lactobacillus acidophilus 100 triệu + Estriol 0,03mg', 'Nhóm dược lý': 'Phụ khoa',
     'Dạng bào chế': 'Viên đặt âm đạo', 'Nơi sản xuất': 'Rottendorf Pharma GmbH, Đức', 'Số đăng ký': 'VN-13115-11', 'Rx/OTC': 'Rx', 'Tủ': '1', 'Ngăn': '7', 'Thẻ': 'Phụ khoa',
     'Quy cách': 'Hộp 1 vỉ × 6 viên', 'Đóng gói': 'hộp|viên|6', 'Điều kiện bảo quản': 'Tủ lạnh 2–8°C'},
]

# 30/12/2026 (thầy Lâm): một nhóm không để ra hai tủ. Nhóm nằm rải rác thì dồn về một ngăn (loại, thẻ) → (tủ, ngăn)
DON = {('Rx', 'Tim mạch'): ('1', '1'), ('Rx', 'Nội tiết'): ('1', '2'), ('Rx', 'Tiêu hóa'): ('1', '6'), ('Rx', 'Tiết niệu'): ('1', '8'), ('Rx', 'Xương khớp'): ('2', '3'),
       ('OTC', 'Đông dược'): ('5', '3'), ('Thực phẩm', 'Thực phẩm'): ('4', '6'), ('Mỹ phẩm', 'Mỹ phẩm'): ('4', '7')}

# Thuốc có cùng sản phẩm ở danh mục 1 (cùng biệt dược, hàm lượng, dạng, nhà sản xuất; đã đối chiếu tay): dùng lại ảnh hộp và điều kiện bảo quản
CUNG = {
    'Vitamin B2 Traphaco': 'Vitamin B2 2mgNE H180v Traphaco',
    'Diamicron MR': 'DiamicronMR 30NE H60v Servier',
    'Metformin stella 500mg': 'Metformin 500mg H60v Stella',
    'Stadovas 5cap': 'Stadovas 5mg H30v Stada',
    'Cimetidine MKP 200': 'Cimetidin 200 H100v Mekophar',
    'Levothyrox': 'Levothyrox 50NE H30v Đức',
    'Thyrozol': 'Thyrozol 5mg Đức',
    'Hidrasec': 'Hidrasec 10mg H16g Abbott',
    'Griseofulvin 500mg': 'Griseofulvin 500NE H20v Mekophar',
    'Griseofulvin 5%': 'Griseofulvin 5% TU10g Mekophar',
    'Acyclovir stella 800 mg': 'Acyclovir 800mg H50v Stella',
    'Methorphan': 'Methorphan H100v Traphaco',
    'Symbicort turbuhaler 160/4.5mcg': 'Symbicort 160/4,5 L120liều AstraZeneca',
    'Prednisolon': 'Prednisolon 5mg H40v Nam Hà',
    'Alpha choay': 'Alpha choay NE H30v Sanofi',
    'Tobrex': 'Tobrex L5ml Alcon',
    'Hydrocortison lidocain- richter': 'Hydrocortison-Lidocain-Richter 125mg/5ml TI L5ml Gedeon Richter',
    'Pallas 250mg': 'Pallas 250mg/5ml H30ô An Thiên',
    'Clorpheniramin 4': 'Clorpheniramin 4mg L200v Hậu Giang',
    'Loratadin': 'Loratadin 10mg H100v TPC',
    'Theralene': 'Theralene 0,05% L90ml Sanofi',
    'Xyzal': 'Xyzal 5mg H10v GSK',
    'Decolgen ND': 'Decolgen ND H120v United',
    'Mekotricin': 'Mekotricin 1mgDT H24v Mekophar',
    'Gastropulgite': 'Gastropulgite 2,5G H30g Ipsen',
    'Atropin sulphat': 'Atropin Sulfat H100ô Hải Dương',
    'Ventolin inhaler': 'Ventoline xịt L200liều GSK',
    'Metronidazol': 'Metronidazol 250NE H500v Hà Tây',
    'Zidocin DHG': 'Zidocin 750.000IU/125NE H20v DHG',
    'Furosemid 40mg': 'Furosemid 40NE H40v TPC',
    'Nifedipin T20 retard': 'Nifedipin 20NE H100v Stada',
    'Cefuroxim 500mg': 'Cefuroxim 500 H100v Vidiphar',
    'Klamentin 500/62.5': 'Klamentin 500/62.5 H24g Hậu Giang',
    'Zaromax': 'Zaromax 500mg H30v Hậu Giang',
    'Zitromax': 'Zitromax 200mg/5ml L15ml Pfizer',
    'Omsergy': 'Omsergy 20mg H100v Ấn',
    'Pantostad': 'Pantostad 40 H28v Stada',
    'Scanneuron': 'Scanneuron H100v Stada',
    'Meritintab': 'Meritintab 100NE H100v Dae Hwa',
    'No spa': 'No-spa 40NE H50v Sanofi',
    'Papaverin 40mg': 'Papaverin 40mg H100v Vidipha',
    'Medrol 16mg': 'Medrol 16NE H30v Pfizer',
    'Adrenalin': 'Adrenalin H10ô Vĩnh Phúc',
    'Lincomycin': 'Lincomycin 600 H10ô Vĩnh Phúc',
    'Vinfadin V20': 'Vinfadin 20mg/2ml TI H10ô Vinphaco',
    'Alvesin 40': 'Alvesin 40 TI L500ml Berlin-Chemie',
    'Morihepamin': 'Morihepamin TI Túi200ml AY Pharmaceuticals',
    'Uniferon B9': 'Uniferon B9 NE H30v Mediplantex',
    'Panadol': 'Panadol 500NE H120v GSK',
    'Stacytine 200 cap': 'Stacytine 200 H100v Stada',
    'Noigel suspension': 'Noigel 15ml G H30g Il-Yang',
    'Phosphalugel': 'Phosphalugel H26g Pháp',
    'Yumangel': 'Yumangel 1g/15ml G H20g Yuhan',
    'Maalox': 'Maalox 400/400NE H48v Sanofi',
    'Voltaren emulgel': 'Voltaren TU20g Novartis',
    'Progestogel 1%': 'Progestogel 1% TU80g Besins',
    'Postinor 1': 'Postinor H1v Hung',
    'Babycanyl': 'Babycanyl L60ml Hà Tây',
}

LOAI = {'rx': 'Rx', 'otc': 'OTC', 'tpbvsk': 'TPBVSK', 'mỹ phẩm': 'Mỹ phẩm', 'thực phẩm': 'Thực phẩm', 'vtyt': 'Vật tư y tế', 'khác': 'Sản phẩm khác'}
THUOC = ('Rx', 'OTC')

def main(tep):
    ws = openpyxl.load_workbook(tep, data_only=True).active
    ds = []
    for i, r in enumerate(ws.iter_rows(min_row=2, values_only=True), 2):
        d = {k: sach(r[j]) for j, k in enumerate(COT)}
        if not d['ten']: continue
        d['den'], d['dong'] = sach(r[21]), i
        d['ten'] = d['ten'].replace('tuủbuhaler', 'turbuhaler'); d['goc'] = f"{d['tu']}.{d['ngan']}"
        if d['ten'] == 'Vitamin B12' and khoa_sdk(d['sdk']) == khoa_sdk('VD-21981-14'):   # hoạt chất và số đăng ký đều là vitamin B2 của Traphaco
            print(f"SỬA TÊN dòng {i} {d['ten']} → Vitamin B2 Traphaco (hoạt chất {d['hc']}, SĐK {d['sdk']})"); d['ten'] = 'Vitamin B2 Traphaco'
        d['loai'] = LOAI.get(d['rx'].lower(), d['rx']); d['han'] = han(d['hd'])
        if d['ten'] in PHU_KHOA: d['the'] = 'Phụ khoa Rx'
        if d['ten'] == 'Volhasan creamgel': d['the'] = 'Dùng ngoài Rx'   # gel bôi (thầy Lâm 30/12/2026)
        if d['ten'] in ('Voltaren emulgel', 'Salonpas', 'Begesic', 'Cotilam'): d['the'] = 'Dùng ngoài OTC'   # thuốc bôi, dán ngoài da
        ds.append(d)
    # 1) kê đơn / không kê đơn theo số đăng ký kiểu mới
    for d in ds:
        s = khoa_sdk(d['sdk'])
        if re.fullmatch(r'893\d{9}', s) and d['loai'] in THUOC:
            dung = 'Rx' if s[4] == '1' else 'OTC'
            if dung != d['loai']: print(f"SỬA LOẠI dòng {d['dong']} {d['ten']}: {d['loai']} → {dung} (SĐK {d['sdk']})"); d['loai'] = dung; d['doi'] = 1
    for d in ds:
        if d['ten'] in KHONG_KE_DON: d['loai'] = 'OTC'; print(f"SỬA LOẠI THEO NHÃN dòng {d['dong']} {d['ten']}: OTC")
    # 2) mỗi tên một dòng; hai dòng cùng số đăng ký và cùng hoạt chất (tên gõ lệch) cũng là một
    nhom = {}
    for d in ds:
        k = khoa_ten(d['ten']); s = khoa_sdk(d['sdk']); d['_k'] = k
        nhom.setdefault(k, []).append(d)
    theo_sdk = {}
    for k, v in nhom.items():
        for d in v:
            s = khoa_sdk(d['sdk'])
            if re.search(r'\d{4,}.*\d', s) and d['loai'] in THUOC + ('TPBVSK',): theo_sdk.setdefault((s, khoa_ten(d['hc'])), set()).add(k)
    for (s, hc), ks in theo_sdk.items():
        ks = [k for k in ks if k in nhom]
        if len(ks) > 1 and hc:
            a, b = sorted(ks, key=lambda k: nhom[k][0]['dong'])[:2]
            if a in b or b in a or a[:6] == b[:6]:
                if 'flu' in (a + b): continue     # Coldacmin và Coldacmin flu là hai tên khác nhau
                nhom[a] += nhom.pop(b)
    def so_moi(d):
        s = khoa_sdk(d['sdk']); m = re.search(r'-(\d{2})$', s)
        return 100 if re.fullmatch(r'\d{12}', s) else int(m[1]) if m else 0
    giu = []
    for v in nhom.values():
        v.sort(key=lambda d: (d['loai'] in THUOC, len({x['_k'] for x in v}) == 1 or khoa_ten(d['ten'].split()[0]) in khoa_ten(d['hc']), bool(d['sdk']), so_moi(d), nam_han(d['han']), -d['dong']), reverse=True)
        c = v[0]; giu.append(c)
        if len(v) > 1:
            print(f"GỘP {c['ten']}: giữ dòng {c['dong']} ({c['goc']}, {c['hc'][:40]}, {c['sdk'] or 'không SĐK'}); bỏ " + '; '.join(f"{x['dong']} ({x['goc']}, {x['hc'][:40]}, {x['sdk'] or 'không SĐK'})" for x in v[1:]))
    giu.sort(key=lambda d: d['dong'])
    # 3) chỗ đứng: tủ, ngăn thật; chuyển theo đề xuất của bảng
    for d in giu:
        d['ks'] = ksdb(d)
        if d['tu'] == 'KSĐB' and not d['ks']: print('!! tủ KSĐB nhưng không nhận ra hoạt chất:', d['dong'], d['ten'], d['hc'])
        if d['ks']:
            if d['tu'] != 'KSĐB': print(f"VÀO TỦ KSĐB dòng {d['dong']} {d['ten']} ({d['goc']}): {d['hc'][:60]} · {d['ks'][:40]}")
            d['tu'], d['ngan'] = 'KSĐB', '1'; continue
        den = d['den']
        if den.startswith('Tủ 4'): d['tu'], d['ngan'] = '4', '1'
        elif re.match(r'\d\.\d', den):
            t, n = (re.split(r'[–-]', den)[-1]).split('.')
            if d.get('doi') and (d['loai'] == 'Rx') != (t in '12'): t, n = ('2', '1') if d['tu'] == '5' else (d['tu'], d['ngan'])
            d['tu'], d['ngan'] = t, n
        the = re.sub(r' (Rx|OTC)$', '', d['the'])
        d['truoc_don'] = f"{d['tu']}.{d['ngan']}"
        if d['ten'] in KHONG_KE_DON: d['tu'], d['ngan'] = KHONG_KE_DON[d['ten']]
        elif (d['loai'], the) in DON: d['tu'], d['ngan'] = DON[d['loai'], the]
        elif the == 'Thuốc tiêm truyền' and d['ngan'] == '6': d['ngan'] = '8'   # 2.6 chỉ còn nhóm Mắt-Mũi-Tai
        elif the == 'TPBVSK' and d['tu'] == '5': d['tu'], d['ngan'] = '4', '5'
        if d['goc'] != f"{d['tu']}.{d['ngan']}": print(f"CHUYỂN dòng {d['dong']} {d['ten']}: {d['goc']} → {d['tu']}.{d['ngan']}")
        if (d['loai'] == 'Rx') != (d['tu'] in '12') or (d['loai'] == 'OTC' and d['tu'] not in '35'): print('!! chỗ đứng không khớp loại:', d['dong'], d['ten'], d['loai'], d['tu'], d['ngan'])
    # 4) quy cách
    t = (GOC / 'public/js/scenarios/_data/tu-thuoc-catalog.js').read_text(encoding='utf-8')
    dong = [json.loads(l.strip().rstrip(',')) for l in t.splitlines() if l.strip().startswith('{')]
    dm1 = {r['Tên biệt dược']: r for r in dong if r.get('Tên biệt dược')}
    for a, b in CUNG.items(): assert b in dm1 and any(d['ten'] == a for d in giu), (a, b)
    ra = []
    for d in giu:
        c = dm1.get(CUNG.get(d['ten'], ''), {})
        g = dong_goi(d['qc'], d['dang'], d['dvt'])
        if not g and d['loai'] in THUOC: print(f"KHÔNG ĐỌC ĐƯỢC QUY CÁCH dòng {d['dong']} {d['ten']}: '{d['qc']}' / {d['dang']}")
        if d['hd'] and not d['han']: print(f"HẠN DÙNG BỎ TRỐNG dòng {d['dong']} {d['ten']}: '{d['hd']}'")
        if not d['sdk'] and d['loai'] in THUOC: print(f"THIẾU SĐK dòng {d['dong']} {d['ten']}")
        ghi = d['dang'][:1].upper() + d['dang'][1:]
        o = {'id': 'NT mô phỏng|' + d['ten'], 'STT Buổi': 'NT mô phỏng', 'Tên hoạt chất': d['ten'], 'Tên biệt dược': d['ten'], 'Hoạt chất, hàm lượng/nồng độ': d['hc'],
             'Nhóm dược lý': d['nhom'], 'Dạng bào chế': ghi, 'Nơi sản xuất': d['nsx'], 'Số đăng ký': d['sdk'], 'Số kiểm soát': d['lo'], 'Hạn sử dụng': d['han'],
             'Rx/OTC': d['loai'], 'KSĐB': d['ks'], 'Tủ': d['tu'], 'Ngăn': d['ngan'], 'Thẻ': re.sub(r' (Rx|OTC)$', '', d['the']), 'Quy cách': g[3] if g else '',
             'Đóng gói': f'{g[0]}|{g[1]}|{g[2]}' if g else '', 'Điều kiện bảo quản': c.get('Điều kiện bảo quản', ''), 'Ảnh theo': c.get('Tên biệt dược', '')}
        ra.append({k: v for k, v in o.items() if v != ''})
    ra += THEM_LANH
    thu = {'1': 1, '2': 2, '3': 3, '4': 4, '5': 5, 'KSĐB': 6}
    ra.sort(key=lambda o: (thu[o['Tủ']], int(o['Ngăn'])))   # sort ổn định: trong ngăn giữ thứ tự của bảng
    assert len({o['id'] for o in ra}) == len(ra)
    RA.write_text('// SINH TỰ ĐỘNG bởi scripts/danh-muc-nt-mo-phong.py — danh mục 2 "Nhà thuốc mô phỏng" của Nhà thuốc thực hành, xếp theo tủ và ngăn thật.\n'
                  '// Đổi dữ liệu: sửa bảng rồi chạy lại script (hoặc sửa thẳng ở đây), sau đó seed --only=tu-thuoc-catalog-2.\n'
                  'export const TU_THUOC_CATALOG_2 = [\n' + ',\n'.join(json.dumps(o, ensure_ascii=False) for o in ra) + '\n];\n', encoding='utf-8')
    if len(sys.argv) > 2:   # chỗ đứng mới của từng dòng trong bảng, để ghi cột Ghi chú
        moi = {id(x): c for v in nhom.values() for c in v[:1] for x in v}
        json.dump([{'dong': d['dong'], 'ten': d['ten'], 'goc': d['goc'], 'giu': moi[id(d)]['dong'], 'ten_giu': moi[id(d)]['ten'], 'moi': f"{moi[id(d)]['tu']}.{moi[id(d)]['ngan']}", 'truoc': moi[id(d)].get('truoc_don', ''),
                    'the': moi[id(d)]['the'], 'loai': moi[id(d)]['loai'], 'loai_doi': moi[id(d)].get('doi', 0), 'ks': moi[id(d)]['ks']} for d in ds], open(sys.argv[2], 'w'), ensure_ascii=False)
    print(f'\n{len(ds)} dòng → {len(ra)} mặt hàng')

main(sys.argv[1])

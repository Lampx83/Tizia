// Hiện khi người khai dưới 16 tuổi: cha mẹ hoặc người giám hộ tự đánh dấu. Máy chủ kiểm lại (server/contexts/identity/profile.js).
export const canChaMe = (tuoi: string) => tuoi.trim() !== '' && Number(tuoi) >= 3 && Number(tuoi) < 16;

export default function ChaMeXacNhan({ v, on }: { v: boolean; on: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-md border border-primary/50 bg-primary/10 p-3 text-sm">
      <input type="checkbox" checked={v} onChange={(e) => on(e.target.checked)} required className="mt-0.5 h-5 w-5 shrink-0" />
      <span>
        <b className="block">Phần dành cho cha mẹ hoặc người giám hộ</b>
        Tôi là cha mẹ hoặc người giám hộ và đồng ý cho con dùng Tizia.
      </span>
    </label>
  );
}

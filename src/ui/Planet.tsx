/** Hành tinh của từng bài: hình trong public/art/bai-N.webp (bản -s cho cỡ nhỏ). Bài sau số 10 dùng lại vòng hình từ đầu. */
export function Planet({ id, size = 120, locked = false }: { id: number; size?: number; locked?: boolean }) {
  const n = (Math.max(1, id) - 1) % 10 + 1;
  return <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden style={{ overflow: 'visible', filter: locked ? 'grayscale(1) brightness(.55)' : undefined }}>
    <image href={`${import.meta.env.BASE_URL}art/bai-${n}${size <= 80 ? '-s' : ''}.webp`} width="120" height="120" /></svg>;
}

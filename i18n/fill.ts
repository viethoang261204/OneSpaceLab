/** Ghép số liệu vào câu đã dịch. {0} là số liệu thứ nhất; {0|lesson|lessons} chọn số ít hay số nhiều theo số liệu thứ nhất. */
export const fill = (s: string, args: unknown[]) => s.replace(/\{(\d+)(?:\|([^|}]*)\|([^}]*))?\}/g, (_, i, one, many) => many === undefined ? String(args[i]) : Number(args[i]) === 1 ? one : many);

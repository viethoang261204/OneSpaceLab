// Tên để chào. Người Việt gọi bằng tên cuối (Đặng Minh Khôi -> Khôi), bạn nước ngoài gọi bằng tên đầu (Emma Wilson -> Emma).
const HO = new Set('nguyen tran le pham hoang huynh phan vu vo dang bui do ho ngo duong ly dinh truong lam doan mai cao trinh luong luu dao ha ta to chau quach tang kieu thai la trieu bach chu hua phung quan vuong tong thach van lo giang nghiem tieu tu diep on ma khuc'.split(' '));
export function callName(name: string) {
  const w = name.trim().split(/\s+/), plain = w[0].normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();
  return HO.has(plain) || /[ăâđêôơưạ-ỹ]/i.test(name) ? w.at(-1)! : w[0];
}

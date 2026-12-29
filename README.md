# Voxel Thần Thú 4P — Co-op Đánh Boss & PvP Tranh bá

Game web 3D voxel online 4 người (hỗ trợ điền đầy bằng AI thông minh), kế thừa bộ 11 mô hình voxel khớp nối phân cấp trong `InstancedMesh` với hệ thống tiến hóa 4 giai đoạn, 4 bản đồ rộng lớn phá hủy được, Minimap thời gian thực, chu kỳ Ngày/Đêm, Ping chiến thuật và bảng tổng kết MVP.

> Dự án chạy độc lập không cần tải thêm thư viện ngoài (`dependencies: {}`): server dùng Node.js thuần với lớp WebSocket chuẩn RFC 6455 (API tương thích `Socket.io`) và bản `Three.js r128` đặt sẵn tại `client/vendor/three.min.js`.

## 1. Cài đặt & Chạy Local

Yêu cầu: **Node.js 18+**.

```bash
npm install
npm start
```

Mở trình duyệt tại: `http://localhost:3000` (hoặc đặt biến môi trường `PORT`).

Chạy kiểm thử tích hợp multiplayer tự động:

```bash
npm test
```

## 2. Chế độ chơi & Tính năng chính

- **Sảnh Tạo Phòng (`#XXXX`):** Nhập tên, tạo phòng 4 ký tự hoặc nhập mã để vào phòng. Chủ phòng chọn Chế độ chơi, Bản đồ, Boss Raid, Bật/Tắt AI và đổi loài thú cho từng ô trống.
- **Co-op Đánh Boss:** 4 thành viên (người hoặc AI) chia sẻ EXP (người hạ nhận 100%, đồng đội nhận 50%), cứu đồng đội gục ngã khi đứng gần 3 giây, vượt 2 đợt quái rồi hợp sức hạ Boss Raid (**Burning Godzilla** hoặc **Kraken Cổ Đại**).
- **PvP Tranh bá (`FFA` & `2v2`):** Tự farm công trình/siêu mỏ tinh thể/quái hoang. Hạ đối thủ rơi tinh thể EXP lớn (~30% tiến độ). Sau 90 giây kích hoạt **vòng bo thu hẹp** về tâm sân.
- **Cơ chế Anti-Snowball:**
  - Thú ở giai đoạn thấp hơn đối thủ gần nhất nhận **+15% tốc độ di chuyển**.
  - Hạ gục thú cấp cao hơn thưởng **x2 EXP (Bounty)**.
  - Chiêu diện rộng mạnh đều có **0.55s–0.65s vận lực + vệt cảnh báo** trên mặt đất; tia nguyên tử/tam nguyên bị chắn bởi vòm đá/tòa nhà còn nguyên vẹn.
- **Tiến hóa 4 Giai đoạn:**
  1. **Con non (Lv.1–2):** `0.55x`, đầu to `1.35x`, mở Chiêu 1.
  2. **Thiếu niên (Lv.3–4):** `0.85x`, mọc sừng/vây/cánh tầm trung/đuôi cong, mở Chiêu 2.
  3. **Trưởng thành (Lv.5–6):** `1.15x`, đủ giáp/gai/sải cánh/Long Châu, mở Chiêu 3.
  4. **Cổ đại / Apex (Lv.7+):** `1.35x`, hào quang nguyên tố phát sáng, +20% tầm chiêu & sát thương.
- **11 Loài thú theo 4 nhóm vai trò:**
  - *Đỡ đòn (Tank, -15% sát thương nhận):* Triceratops, Golem Đá.
  - *Đấu sĩ (Bruiser):* Godzilla, T-Rex, Spinosaurus (+20% tốc độ dưới nước).
  - *Sát thủ (Assassin):* Bọ cạp Độc, Wyvern Lửa.
  - *Hỗ trợ & Khống chế:* Thanh Long, Kraken (+20% tốc độ dưới nước), Phượng hoàng (Niết bàn hồi chiêu 18s), Hydra 3 Đầu.
- **4 Bản đồ rộng lớn (bán kính 180):** Thành phố Ven Biển, Quần đảo Núi Lửa (mưa nham thạch), Sa mạc Đền Cổ (kim tự tháp 4 tầng + bão cát), Rừng Băng & Tháp Pha Lê (mặt băng trượt đà).
- **Tính năng mở rộng:** Minimap tròn thời gian thực, 4 Ngọc Buff (Hồi máu, Cuồng nộ, Tăng tốc, Khiên), chu kỳ Ngày/Đêm tăng phát quang ban đêm, 4 Ping chiến thuật (`G`), và bảng tổng kết MVP.

## 3. Điều khiển

- **Di chuyển:** `WASD` / phím mũi tên, chạm đất trên PC, hoặc cần điều khiển cảm ứng trên di động.
- **Xoay / Thu phóng camera:** Kéo chuột trái trên màn hình / cuộn chuột.
- **Kỹ năng:** Phím `1`, `2`, `3` hoặc bấm trực tiếp nút kỹ năng.
- **Ping chiến thuật:** Phím `G` hoặc nút `Ping (G)` để chọn *Tập trung Boss!*, *Cứu tôi!*, *Ăn mỏ này!*, *Rút lui!*.

## 4. Đẩy mã nguồn lên GitHub

```bash
git remote add origin https://github.com/<tai-khoan>/<ten-repo>.git
git branch -M main
git push -u origin main
```

import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Truck,
  ShieldCheck,
  Headphones,
  KeyRound,
  X,
  RefreshCw,
  ArrowLeft,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import axiosClient from "../api/axiosClient";

// Logo thương hiệu tự động tách nền giấy và căn tỷ lệ chuẩn
function BrandLogo() {
  const [cleanLogoUrl, setCleanLogoUrl] = useState(null);
  const [imgSrc, setImgSrc] = useState("/images/logo.jpg");
  const [imgFailed, setImgFailed] = useState(false);

  const handleImageLoad = (e) => {
    try {
      const img = e.target;
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (!w || !h) return;

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;

      const corners = [
        0,
        (w - 1) * 4,
        (h - 1) * w * 4,
        ((h - 1) * w + (w - 1)) * 4,
      ];
      let bgR = 0,
        bgG = 0,
        bgB = 0;
      corners.forEach((idx) => {
        bgR += data[idx];
        bgG += data[idx + 1];
        bgB += data[idx + 2];
      });
      bgR /= 4;
      bgG /= 4;
      bgB /= 4;

      let minX = w,
        minY = h,
        maxX = 0,
        maxY = 0;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          const dist = Math.sqrt(
            (r - bgR) * (r - bgR) +
              (g - bgG) * (g - bgG) +
              (b - bgB) * (b - bgB),
          );

          let alpha = 255;
          if (dist < 26) {
            alpha = 0;
          } else if (dist < 85) {
            alpha = Math.round(((dist - 26) / 59) * 255);
          }
          data[i + 3] = alpha;

          if (alpha > 80) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      ctx.putImageData(imageData, 0, 0);

      if (maxX > minX && maxY > minY) {
        const pad = 4;
        const cropX = Math.max(0, minX - pad);
        const cropY = Math.max(0, minY - pad);
        const cropW = Math.min(w - cropX, maxX - minX + pad * 2);
        const cropH = Math.min(h - cropY, maxY - minY + pad * 2);

        const trimmedCanvas = document.createElement("canvas");
        trimmedCanvas.width = cropW;
        trimmedCanvas.height = cropH;
        trimmedCanvas
          .getContext("2d")
          .drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

        setCleanLogoUrl(trimmedCanvas.toDataURL("image/png"));
      } else {
        setCleanLogoUrl(canvas.toDataURL("image/png"));
      }
    } catch {
      // Fallback
    }
  };

  const handleImageError = () => {
    if (imgSrc === "/images/logo.jpg") {
      setImgSrc("/img/logo.jpg");
    } else if (imgSrc === "/img/logo.jpg") {
      setImgSrc("/images/logo.png");
    } else {
      setImgFailed(true);
    }
  };

  return (
    <Link
      to="/"
      className="inline-flex flex-col items-center justify-center group select-none"
    >
      {!imgFailed ? (
        <div className="h-[116px] flex items-center justify-center">
          {!cleanLogoUrl ? (
            <img
              src={imgSrc}
              alt=""
              onLoad={handleImageLoad}
              onError={handleImageError}
              className="h-[116px] w-auto object-contain mix-blend-multiply"
            />
          ) : (
            <img
              src={cleanLogoUrl}
              alt="Do Florist Logo"
              className="h-[116px] w-auto object-contain transition-transform duration-300 group-hover:scale-105"
            />
          )}
        </div>
      ) : (
        <span className="font-serif-editorial italic text-4xl font-bold text-[#585535] py-2">
          Do Florist
        </span>
      )}
    </Link>
  );
}

// Component tách nền đen của bouquet-login.jpg thành trong suốt để hòa mượt vào nền kem
function BouquetArtwork() {
  const [cleanBouquetUrl, setCleanBouquetUrl] = useState(null);
  const [srcIndex, setSrcIndex] = useState(0);

  const candidatePaths = [
    "/img/bouquet-login.jpg",
    "/images/bouquet-login.jpg",
    "/img/bouquet-login.png",
    "/images/bouquet-login.png",
  ];

  const handleImageError = () => {
    if (srcIndex < candidatePaths.length - 1) {
      setSrcIndex((prev) => prev + 1);
    }
  };

  const handleImageLoad = (e) => {
    try {
      const img = e.target;
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (!w || !h) return;

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;

      // Xóa nền đen đặc (R, G, B gần 0) nhưng vẫn giữ nguyên lá xanh đậm & nơ rêu
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const maxChannel = Math.max(r, g, b);

        if (maxChannel < 16) {
          data[i + 3] = 0;
        } else if (maxChannel < 42) {
          data[i + 3] = Math.round(((maxChannel - 16) / 26) * 255);
        }
      }

      ctx.putImageData(imageData, 0, 0);
      setCleanBouquetUrl(canvas.toDataURL("image/png"));
    } catch {
      // Fallback nếu không đọc được canvas
    }
  };

  return (
    <div className="hidden lg:block absolute inset-y-0 left-0 w-[56%] pointer-events-none select-none overflow-hidden">
      {/* Ánh sáng hào quang kem dịu phía sau bó hoa */}
      <div
        className="absolute top-1/2 left-[32%] -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full blur-3xl opacity-75"
        style={{
          background:
            "radial-gradient(circle, #fbf7f0 0%, rgba(239,231,218,0) 72%)",
        }}
      />

      {!cleanBouquetUrl && (
        <img
          src={candidatePaths[srcIndex]}
          alt=""
          onLoad={handleImageLoad}
          onError={handleImageError}
          className="opacity-0 w-1 h-1"
        />
      )}

      {cleanBouquetUrl && (
        <img
          src={cleanBouquetUrl}
          alt="Do Florist Bouquet"
          className="h-[104%] w-auto max-w-none object-contain object-left-bottom -ml-6 mt-2 drop-shadow-[12px_20px_32px_rgba(88,85,53,0.18)]"
        />
      )}
    </div>
  );
}

// Họa tiết nhành lá chìm góc phải màn hình
function BotanicalCorner({ className }) {
  return (
    <svg className={className} viewBox="0 0 220 220" fill="none">
      <path
        d="M210 10C155 35 110 85 85 150"
        stroke="#585535"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
      <path
        d="M165 36C145 20 120 24 112 38C130 44 150 43 165 36Z"
        fill="#585535"
        fillOpacity="0.24"
      />
      <path
        d="M135 66C110 55 88 64 84 80C104 82 122 76 135 66Z"
        fill="#585535"
        fillOpacity="0.2"
      />
      <path
        d="M110 102C85 95 66 108 65 124C84 123 100 114 110 102Z"
        fill="#585535"
        fillOpacity="0.16"
      />
      <path
        d="M178 44C192 64 188 88 174 96C167 78 169 59 178 44Z"
        fill="#585535"
        fillOpacity="0.2"
      />
      <path
        d="M146 76C162 94 160 118 146 128C138 110 139 91 146 76Z"
        fill="#585535"
        fillOpacity="0.16"
      />
    </svg>
  );
}

export default function LoginPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // State Modal Quên mật khẩu (2 bước: 1 = Nhập Gmail gửi OTP, 2 = Nhập OTP & Mật khẩu mới)
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState(1);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showNewPw, setShowNewPw] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [forgotNotice, setForgotNotice] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  const { login } = useAuth();
  const navigate = useNavigate();

  // Đếm ngược thời gian gửi lại OTP
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfoMsg("");
    setLoading(true);
    try {
      const loggedUser = await login(identifier, password);
      if (
        loggedUser.role === "ADMIN" ||
        loggedUser.role === "MANAGER" ||
        loggedUser.role === "STAFF" ||
        loggedUser.role === "FLORIST" ||
        loggedUser.role === "SHIPPER"
      ) {
        navigate("/admin");
      } else {
        navigate("/");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Email/SĐT hoặc mật khẩu chưa chính xác.",
      );
    } finally {
      setLoading(false);
    }
  };

  const openForgotModal = () => {
    setError("");
    setInfoMsg("");
    setForgotError("");
    setForgotNotice("");
    setForgotStep(1);
    setForgotOtp("");
    setNewPassword("");
    setConfirmNewPassword("");
    setForgotEmail(identifier.includes("@") ? identifier.trim() : "");
    setForgotOpen(true);
  };

  const handleSendResetOtp = async (e) => {
    if (e) e.preventDefault();
    setForgotError("");
    setForgotNotice("");
    setForgotLoading(true);
    try {
      const res = await axiosClient.post("/auth/forgot-password/send-otp", {
        email: forgotEmail.trim(),
      });
      setForgotNotice(
        res.data?.message || "Đã gửi mã OTP 6 số tới Gmail của bạn.",
      );
      setForgotStep(2);
      setResendCooldown(60);
    } catch (err) {
      setForgotError(
        err.response?.data?.message ||
          "Không thể gửi mã OTP. Vui lòng kiểm tra lại địa chỉ Gmail.",
      );
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setForgotError("");
    setForgotNotice("");

    if (newPassword.length < 6) {
      setForgotError("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setForgotError("Xác nhận mật khẩu mới không khớp.");
      return;
    }

    setForgotLoading(true);
    try {
      const res = await axiosClient.post("/auth/forgot-password/reset", {
        email: forgotEmail.trim(),
        otp: forgotOtp.trim(),
        newPassword,
        confirmPassword: confirmNewPassword,
      });
      const cleanEmail = forgotEmail.trim().toLowerCase();
      setForgotOpen(false);
      setIdentifier(cleanEmail);
      setPassword("");
      setInfoMsg(
        res.data?.message ||
          "Đặt lại mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới.",
      );
    } catch (err) {
      setForgotError(
        err.response?.data?.message ||
          "Mã OTP không chính xác hoặc đã hết hạn.",
      );
    } finally {
      setForgotLoading(false);
    }
  };

  const handleSocialNotice = (provider) => {
    setError("");
    setInfoMsg(
      `Tính năng đăng nhập nhanh qua ${provider} đang được tích hợp. Vui lòng dùng Email hoặc SĐT bên trên.`,
    );
  };

  return (
    <div
      className="min-h-screen w-full relative overflow-hidden flex items-center"
      style={{
        background:
          "radial-gradient(circle at 28% 48%, #f7f1e6 0%, #efe6d7 52%, #e8decb 100%)",
      }}
    >
      {/* Ảnh bó hoa bouquet-login.jpg đã tách sạch nền đen */}
      <BouquetArtwork />

      {/* Họa tiết nhành lá góc trên & góc dưới bên phải */}
      <BotanicalCorner className="w-56 h-56 absolute -top-3 -right-3 pointer-events-none z-0" />
      <BotanicalCorner className="w-52 h-52 absolute -bottom-5 -right-3 rotate-90 pointer-events-none z-0" />

      {/* CONTAINER NỘI DUNG CHÍNH */}
      <div className="relative z-10 w-full max-w-[1320px] mx-auto px-4 sm:px-8 lg:px-14 py-6 min-h-screen flex flex-col lg:flex-row items-center justify-between gap-8">
        {/* CỘT TRÁI: 3 cam kết dịch vụ ở góc dưới bên trái */}
        <div className="hidden lg:flex flex-col justify-end items-end self-stretch flex-1 pr-0 xl:pr-4 pb-3">
          <div className="inline-flex items-center gap-6 py-2 translate-x-5 xl:translate-x-8">
            {/* Cam kết 1 */}
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#e8decb]/65 border border-[#cfc3ad] flex items-center justify-center text-[#585535]">
                <Truck className="w-4 h-4" />
              </div>
              <div className="leading-tight">
                <p className="text-[12.5px] font-semibold text-[#47452a]">
                  Giao hàng
                </p>
                <p className="text-[12px] text-[#6e6b4b]">hỏa tốc 90 phút</p>
              </div>
            </div>

            <span className="h-7 w-[1px] bg-[#d4c8b4]" />

            {/* Cam kết 2 */}
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#e8decb]/65 border border-[#cfc3ad] flex items-center justify-center text-[#585535]">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="leading-tight">
                <p className="text-[12.5px] font-semibold text-[#47452a]">
                  Thanh toán
                </p>
                <p className="text-[12px] text-[#6e6b4b]">an toàn</p>
              </div>
            </div>

            <span className="h-7 w-[1px] bg-[#d4c8b4]" />

            {/* Cam kết 3 */}
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#e8decb]/65 border border-[#cfc3ad] flex items-center justify-center text-[#585535]">
                <Headphones className="w-4 h-4" />
              </div>
              <div className="leading-tight">
                <p className="text-[12.5px] font-semibold text-[#47452a]">
                  Hỗ trợ 24/7
                </p>
                <p className="text-[11.5px] text-[#6e6b4b]">Tư vấn tận tâm</p>
              </div>
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: Thẻ Đăng nhập Do Florist */}
        <div className="w-full max-w-[430px] bg-[#f8f3eb]/95 backdrop-blur-xs rounded-[26px] border border-[#e3dacb] shadow-[0_20px_50px_rgba(88,85,53,0.11)] px-7 py-7 sm:px-9 sm:py-8 shrink-0">
          {/* Logo thương hiệu */}
          <div className="flex justify-center mb-1.5">
            <BrandLogo />
          </div>

          {/* Tiêu đề & Mô tả */}
          <div className="text-center mb-5">
            <h1 className="font-serif-editorial text-[34px] leading-tight font-bold text-[#47452a]">
              Đăng nhập
            </h1>
            <p className="text-[12.5px] text-[#6e6b4b] mt-1">
              Quản lý đơn hàng, sản phẩm và vận hành cửa hàng hoa
            </p>
          </div>

          {/* Thông báo */}
          {error && (
            <div className="mb-3.5 bg-red-50/90 border border-red-200 text-red-700 text-xs px-3.5 py-2 rounded-xl">
              {error}
            </div>
          )}
          {infoMsg && (
            <div className="mb-3.5 bg-emerald-50/95 border border-emerald-200 text-emerald-800 text-xs px-3.5 py-2 rounded-xl font-medium">
              {infoMsg}
            </div>
          )}

          {/* Form nhập liệu */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="relative">
              <Mail className="w-[17px] h-[17px] text-[#6e6b4b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Email hoặc số điện thoại"
                className="w-full bg-[#fcfaf6] border border-[#e3dacb] focus:border-[#585535] focus:ring-2 focus:ring-[#585535]/15 rounded-xl py-2.5 pl-10 pr-4 text-[13.5px] text-[#3b3922] placeholder-[#9b967e] outline-none transition"
              />
            </div>

            <div className="relative">
              <Lock className="w-[17px] h-[17px] text-[#6e6b4b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mật khẩu"
                className="w-full bg-[#fcfaf6] border border-[#e3dacb] focus:border-[#585535] focus:ring-2 focus:ring-[#585535]/15 rounded-xl py-2.5 pl-10 pr-10 text-[13.5px] text-[#3b3922] placeholder-[#9b967e] outline-none transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Hiện hoặc ẩn mật khẩu"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6e6b4b] hover:text-[#47452a] cursor-pointer transition"
              >
                {showPassword ? (
                  <EyeOff className="w-[17px] h-[17px]" />
                ) : (
                  <Eye className="w-[17px] h-[17px]" />
                )}
              </button>
            </div>

            {/* Ghi nhớ đăng nhập & Quên mật khẩu */}
            <div className="flex items-center justify-between text-xs text-[#605d42] pt-0.5">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-[#cfc5b2] accent-[#585535] cursor-pointer"
                />
                <span>Ghi nhớ đăng nhập</span>
              </label>

              <button
                type="button"
                onClick={openForgotModal}
                className="underline hover:text-[#3b3922] font-medium transition cursor-pointer"
              >
                Quên mật khẩu?
              </button>
            </div>

            {/* Nút Đăng nhập */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#585535] hover:bg-[#464429] disabled:bg-[#99957a] text-white font-medium py-3 rounded-xl text-sm shadow-sm transition cursor-pointer flex items-center justify-center gap-2 mt-1"
            >
              <span>{loading ? "Đang xác thực..." : "Đăng nhập"}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {/* Đường kẻ phân cách */}
          <div className="flex items-center gap-3 my-4">
            <span className="h-[1px] flex-1 bg-[#e3dacb]" />
            <span className="text-[11.5px] text-[#6e6b4b]">
              Hoặc tiếp tục với
            </span>
            <span className="h-[1px] flex-1 bg-[#e3dacb]" />
          </div>

          {/* Nút Google & Zalo */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleSocialNotice("Google")}
              className="bg-[#fcfaf6] hover:bg-[#f2ece0] border border-[#e3dacb] rounded-xl py-2 px-4 flex items-center justify-center gap-2 text-[13.5px] font-medium text-[#3b3922] transition cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#EA4335"
                  d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.77 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.91 6.16-4.91z"
                />
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
              </svg>
              <span>Google</span>
            </button>

            <button
              type="button"
              onClick={() => handleSocialNotice("Zalo")}
              className="bg-[#fcfaf6] hover:bg-[#f2ece0] border border-[#e3dacb] rounded-xl py-2 px-4 flex items-center justify-center gap-2 text-[13.5px] font-medium text-[#3b3922] transition cursor-pointer"
            >
              <span className="w-5 h-5 rounded-md bg-[#0068FF] text-white text-[9px] font-bold flex items-center justify-center tracking-tighter">
                Zalo
              </span>
              <span>Zalo</span>
            </button>
          </div>

          {/* Link chuyển sang Đăng ký */}
          <p className="text-center text-xs text-[#605d42] mt-5">
            Chưa có tài khoản?{" "}
            <Link
              to="/register"
              className="font-semibold text-[#3b3922] underline hover:text-[#585535] transition"
            >
              Đăng ký ngay
            </Link>
          </p>
        </div>
      </div>

      {/* ==================== MODAL QUÊN MẬT KHẨU (2 BƯỚC OTP) ==================== */}
      {forgotOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-[410px] bg-[#f8f3eb] border border-[#dcd2c0] rounded-[24px] shadow-2xl p-6 sm:p-7 relative">
            {/* Nút đóng */}
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              aria-label="Đóng"
              className="absolute top-4 right-4 p-1.5 rounded-xl bg-[#efe7da] hover:bg-[#e3d8c3] text-[#47452a] transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header modal */}
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-[#585535] text-white flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-serif-editorial text-2xl font-bold text-[#47452a] leading-tight">
                  Khôi phục mật khẩu
                </h2>
                <p className="text-[11.5px] text-[#6e6b4b]">
                  {forgotStep === 1
                    ? "Bước 1/2: Nhập Gmail đã đăng ký để nhận mã OTP"
                    : "Bước 2/2: Nhập mã OTP 6 số và thiết lập mật khẩu mới"}
                </p>
              </div>
            </div>

            {forgotError && (
              <div className="mb-3.5 bg-red-50 border border-red-200 text-red-700 text-xs px-3.5 py-2 rounded-xl">
                {forgotError}
              </div>
            )}
            {forgotNotice && (
              <div className="mb-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-3.5 py-2 rounded-xl">
                {forgotNotice}
              </div>
            )}

            {/* BƯỚC 1: NHẬP GMAIL GỬI OTP */}
            {forgotStep === 1 && (
              <form onSubmit={handleSendResetOtp} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#47452a] mb-1.5">
                    Địa chỉ Gmail đăng ký tài khoản
                  </label>
                  <div className="relative">
                    <Mail className="w-[17px] h-[17px] text-[#6e6b4b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      autoFocus
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="vi.du@gmail.com"
                      className="w-full bg-[#fcfaf6] border border-[#dcd2c0] focus:border-[#585535] focus:ring-2 focus:ring-[#585535]/15 rounded-xl py-2.5 pl-10 pr-4 text-[13.5px] text-[#3b3922] outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full bg-[#585535] hover:bg-[#464429] disabled:bg-[#99957a] text-white font-medium py-2.5 rounded-xl text-sm transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>
                    {forgotLoading
                      ? "Đang gửi mã OTP..."
                      : "Gửi mã OTP xác thực"}
                  </span>
                  {!forgotLoading && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>
            )}

            {/* BƯỚC 2: NHẬP OTP & MẬT KHẨU MỚI */}
            {forgotStep === 2 && (
              <form onSubmit={handleResetPassword} className="space-y-3">
                <div className="flex items-center justify-between bg-[#efe7da]/75 border border-[#dcd2c0] rounded-xl px-3 py-2 text-xs">
                  <span className="text-[#47452a] truncate">
                    Gmail: <strong>{forgotEmail}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotStep(1);
                      setForgotError("");
                      setForgotNotice("");
                    }}
                    className="text-[#585535] font-semibold underline shrink-0 ml-2 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3 h-3" /> Đổi Gmail
                  </button>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-[#47452a]">
                      Mã OTP 6 số
                    </label>
                    <button
                      type="button"
                      disabled={resendCooldown > 0 || forgotLoading}
                      onClick={() => handleSendResetOtp()}
                      className="text-[11px] font-semibold text-[#585535] disabled:text-[#8a8668] underline inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <RefreshCw className="w-3 h-3" />
                      {resendCooldown > 0
                        ? `Gửi lại sau ${resendCooldown}s`
                        : "Gửi lại mã OTP"}
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={forgotOtp}
                    onChange={(e) =>
                      setForgotOtp(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="••••••"
                    className="w-full bg-[#fcfaf6] border border-[#dcd2c0] focus:border-[#585535] rounded-xl py-2.5 px-4 text-center font-mono text-lg tracking-[0.4em] font-bold text-[#3b3922] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#47452a] mb-1">
                    Mật khẩu mới (Tối thiểu 6 ký tự)
                  </label>
                  <div className="relative">
                    <Lock className="w-[16px] h-[16px] text-[#6e6b4b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showNewPw ? "text" : "password"}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Nhập mật khẩu mới"
                      className="w-full bg-[#fcfaf6] border border-[#dcd2c0] focus:border-[#585535] rounded-xl py-2.5 pl-10 pr-10 text-[13px] text-[#3b3922] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw(!showNewPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6e6b4b] cursor-pointer"
                    >
                      {showNewPw ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#47452a] mb-1">
                    Xác nhận mật khẩu mới
                  </label>
                  <div className="relative">
                    <Lock className="w-[16px] h-[16px] text-[#6e6b4b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showNewPw ? "text" : "password"}
                      required
                      minLength={6}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Nhập lại mật khẩu mới"
                      className="w-full bg-[#fcfaf6] border border-[#dcd2c0] focus:border-[#585535] rounded-xl py-2.5 pl-10 pr-4 text-[13px] text-[#3b3922] outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full bg-[#585535] hover:bg-[#464429] disabled:bg-[#99957a] text-white font-medium py-2.5 rounded-xl text-sm transition cursor-pointer mt-1"
                >
                  {forgotLoading
                    ? "Đang cập nhật mật khẩu..."
                    : "Xác nhận đặt lại mật khẩu"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

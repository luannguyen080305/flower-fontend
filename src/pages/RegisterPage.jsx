import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Mail,
  Lock,
  User,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
  Truck,
  ShieldCheck,
  Headphones,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function BrandLogo() {
  const [cleanLogoUrl, setCleanLogoUrl] = useState(null);
  const [imgSrc, setImgSrc] = useState('/images/logo.jpg');
  const [imgFailed, setImgFailed] = useState(false);

  const handleImageLoad = (e) => {
    try {
      const img = e.target;
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (!w || !h) return;

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;

      const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + (w - 1)) * 4];
      let bgR = 0, bgG = 0, bgB = 0;
      corners.forEach((idx) => {
        bgR += data[idx];
        bgG += data[idx + 1];
        bgB += data[idx + 2];
      });
      bgR /= 4;
      bgG /= 4;
      bgB /= 4;

      let minX = w, minY = h, maxX = 0, maxY = 0;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          const dist = Math.sqrt(
            (r - bgR) * (r - bgR) + (g - bgG) * (g - bgG) + (b - bgB) * (b - bgB)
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

        const trimmedCanvas = document.createElement('canvas');
        trimmedCanvas.width = cropW;
        trimmedCanvas.height = cropH;
        trimmedCanvas
          .getContext('2d')
          .drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

        setCleanLogoUrl(trimmedCanvas.toDataURL('image/png'));
      } else {
        setCleanLogoUrl(canvas.toDataURL('image/png'));
      }
    } catch {
      // Fallback
    }
  };

  const handleImageError = () => {
    if (imgSrc === '/images/logo.jpg') {
      setImgSrc('/img/logo.jpg');
    } else if (imgSrc === '/img/logo.jpg') {
      setImgSrc('/images/logo.png');
    } else {
      setImgFailed(true);
    }
  };

  return (
    <Link to="/" className="inline-flex flex-col items-center justify-center group select-none">
      {!imgFailed ? (
        <div className="h-[100px] flex items-center justify-center">
          {!cleanLogoUrl ? (
            <img
              src={imgSrc}
              alt=""
              onLoad={handleImageLoad}
              onError={handleImageError}
              className="h-[100px] w-auto object-contain mix-blend-multiply"
            />
          ) : (
            <img
              src={cleanLogoUrl}
              alt="Do Florist Logo"
              className="h-[100px] w-auto object-contain transition-transform duration-300 group-hover:scale-105"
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

function BouquetArtwork() {
  const [cleanBouquetUrl, setCleanBouquetUrl] = useState(null);
  const [srcIndex, setSrcIndex] = useState(0);

  const candidatePaths = [
    '/img/bouquet-login.jpg',
    '/images/bouquet-login.jpg',
    '/img/bouquet-login.png',
    '/images/bouquet-login.png',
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

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;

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
      setCleanBouquetUrl(canvas.toDataURL('image/png'));
    } catch {
      // Fallback
    }
  };

  return (
    <div className="hidden lg:block absolute inset-y-0 left-0 w-[56%] pointer-events-none select-none overflow-hidden">
      <div
        className="absolute top-1/2 left-[32%] -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full blur-3xl opacity-75"
        style={{ background: 'radial-gradient(circle, #fbf7f0 0%, rgba(239,231,218,0) 72%)' }}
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

function BotanicalCorner({ className }) {
  return (
    <svg className={className} viewBox="0 0 220 220" fill="none">
      <path d="M210 10C155 35 110 85 85 150" stroke="#585535" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.45" />
      <path d="M165 36C145 20 120 24 112 38C130 44 150 43 165 36Z" fill="#585535" fillOpacity="0.24" />
      <path d="M135 66C110 55 88 64 84 80C104 82 122 76 135 66Z" fill="#585535" fillOpacity="0.2" />
      <path d="M110 102C85 95 66 108 65 124C84 123 100 114 110 102Z" fill="#585535" fillOpacity="0.16" />
      <path d="M178 44C192 64 188 88 174 96C167 78 169 59 178 44Z" fill="#585535" fillOpacity="0.2" />
      <path d="M146 76C162 94 160 118 146 128C138 110 139 91 146 76Z" fill="#585535" fillOpacity="0.16" />
    </svg>
  );
}

export default function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName || !trimmedPhone || !trimmedEmail || !password) {
      setError('Vui lòng nhập đầy đủ họ tên, SĐT, Gmail và mật khẩu.');
      return;
    }

    if (password.length < 6) {
      setError('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Mật khẩu nhập lại không trùng khớp. Vui lòng kiểm tra lại.');
      return;
    }

    setLoading(true);
    try {
      await register({
        fullName: trimmedName,
        phone: trimmedPhone,
        email: trimmedEmail,
        password,
      });
      navigate('/');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Đăng ký không thành công. Vui lòng kiểm tra lại thông tin.'
      );
    } finally {
      setLoading(false);
    }
  };

  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  return (
    <div
      className="min-h-screen w-full relative overflow-hidden flex items-center"
      style={{
        background: 'radial-gradient(circle at 28% 48%, #f7f1e6 0%, #efe6d7 52%, #e8decb 100%)',
      }}
    >
      <BouquetArtwork />

      <BotanicalCorner className="w-56 h-56 absolute -top-3 -right-3 pointer-events-none z-0" />
      <BotanicalCorner className="w-52 h-52 absolute -bottom-5 -right-3 rotate-90 pointer-events-none z-0" />

      <div className="relative z-10 w-full max-w-[1320px] mx-auto px-4 sm:px-8 lg:px-14 py-4 min-h-screen flex flex-col lg:flex-row items-center justify-between gap-8">
        {/* CỘT TRÁI: 3 cam kết dịch vụ nằm cạnh chân bó hoa */}
        <div className="hidden lg:flex flex-col justify-end items-end self-stretch flex-1 pr-0 xl:pr-4 pb-3">
          <div className="inline-flex items-center gap-6 py-2 translate-x-5 xl:translate-x-8">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#e8decb]/65 border border-[#cfc3ad] flex items-center justify-center text-[#585535]">
                <Truck className="w-4 h-4" />
              </div>
              <div className="leading-tight">
                <p className="text-[12.5px] font-semibold text-[#47452a]">Giao hàng</p>
                <p className="text-[12px] text-[#6e6b4b]">hỏa tốc 90 phút</p>
              </div>
            </div>

            <span className="h-7 w-[1px] bg-[#d4c8b4]" />

            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#e8decb]/65 border border-[#cfc3ad] flex items-center justify-center text-[#585535]">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="leading-tight">
                <p className="text-[12.5px] font-semibold text-[#47452a]">Thanh toán</p>
                <p className="text-[12px] text-[#6e6b4b]">an toàn</p>
              </div>
            </div>

            <span className="h-7 w-[1px] bg-[#d4c8b4]" />

            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#e8decb]/65 border border-[#cfc3ad] flex items-center justify-center text-[#585535]">
                <Headphones className="w-4 h-4" />
              </div>
              <div className="leading-tight">
                <p className="text-[12.5px] font-semibold text-[#47452a]">Hỗ trợ 24/7</p>
                <p className="text-[11.5px] text-[#6e6b4b]">Tư vấn tận tâm</p>
              </div>
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: Thẻ Đăng ký Khách hàng */}
        <div className="w-full max-w-[435px] bg-[#f8f3eb]/95 backdrop-blur-xs rounded-[26px] border border-[#e3dacb] shadow-[0_20px_50px_rgba(88,85,53,0.11)] px-7 py-6 sm:px-9 sm:py-7 shrink-0">
          <div className="flex justify-center mb-1">
            <BrandLogo />
          </div>

          <div className="text-center mb-5">
            <h1 className="font-serif-editorial text-[32px] leading-tight font-bold text-[#47452a]">
              Đăng ký thành viên
            </h1>
            <p className="text-[12.5px] text-[#6e6b4b] mt-1">
              Tích điểm ưu đãi và theo dõi đơn hoa theo thời gian thực
            </p>
          </div>

          {error && (
            <div className="mb-3 bg-red-50/90 border border-red-200 text-red-700 text-xs px-3.5 py-2 rounded-xl">
              {error}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-3">
            {/* Họ và tên */}
            <div className="relative">
              <User className="w-[17px] h-[17px] text-[#6e6b4b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Họ và tên"
                className="w-full bg-[#fcfaf6] border border-[#e3dacb] focus:border-[#585535] focus:ring-2 focus:ring-[#585535]/15 rounded-xl py-2.5 pl-10 pr-4 text-[13.5px] text-[#3b3922] placeholder-[#9b967e] outline-none transition"
              />
            </div>

            {/* Số điện thoại */}
            <div className="relative">
              <Phone className="w-[17px] h-[17px] text-[#6e6b4b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="tel"
                autoComplete="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Số điện thoại"
                className="w-full bg-[#fcfaf6] border border-[#e3dacb] focus:border-[#585535] focus:ring-2 focus:ring-[#585535]/15 rounded-xl py-2.5 pl-10 pr-4 text-[13.5px] text-[#3b3922] placeholder-[#9b967e] outline-none transition"
              />
            </div>

            {/* Địa chỉ Gmail */}
            <div className="relative">
              <Mail className="w-[17px] h-[17px] text-[#6e6b4b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Địa chỉ Gmail"
                className="w-full bg-[#fcfaf6] border border-[#e3dacb] focus:border-[#585535] focus:ring-2 focus:ring-[#585535]/15 rounded-xl py-2.5 pl-10 pr-4 text-[13.5px] text-[#3b3922] placeholder-[#9b967e] outline-none transition"
              />
            </div>

            {/* Mật khẩu */}
            <div className="relative">
              <Lock className="w-[17px] h-[17px] text-[#6e6b4b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                className="w-full bg-[#fcfaf6] border border-[#e3dacb] focus:border-[#585535] focus:ring-2 focus:ring-[#585535]/15 rounded-xl py-2.5 pl-10 pr-10 text-[13.5px] text-[#3b3922] placeholder-[#9b967e] outline-none transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Hiện hoặc ẩn mật khẩu"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6e6b4b] hover:text-[#47452a] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-[17px] h-[17px]" /> : <Eye className="w-[17px] h-[17px]" />}
              </button>
            </div>

            {/* Nhập lại mật khẩu */}
            <div>
              <div className="relative">
                <Lock className="w-[17px] h-[17px] text-[#6e6b4b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu"
                  className={`w-full bg-[#fcfaf6] border rounded-xl py-2.5 pl-10 pr-10 text-[13.5px] text-[#3b3922] placeholder-[#9b967e] outline-none transition ${
                    passwordsMismatch
                      ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/15'
                      : passwordsMatch
                      ? 'border-[#585535] focus:border-[#585535] focus:ring-2 focus:ring-[#585535]/15'
                      : 'border-[#e3dacb] focus:border-[#585535] focus:ring-2 focus:ring-[#585535]/15'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label="Hiện hoặc ẩn mật khẩu nhập lại"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6e6b4b] hover:text-[#47452a] cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="w-[17px] h-[17px]" /> : <Eye className="w-[17px] h-[17px]" />}
                </button>
              </div>

              {passwordsMismatch && (
                <p className="text-[11px] text-red-600 mt-1 pl-1">
                  Mật khẩu nhập lại chưa khớp
                </p>
              )}
              {passwordsMatch && (
                <p className="text-[11px] text-[#585535] mt-1 pl-1">
                  Mật khẩu đã trùng khớp
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#585535] hover:bg-[#464429] disabled:bg-[#99957a] text-white font-medium py-3 rounded-xl text-sm shadow-sm transition cursor-pointer flex items-center justify-center gap-2 mt-1"
            >
              <span>{loading ? 'Đang đăng ký...' : 'Đăng ký tài khoản'}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <p className="text-center text-xs text-[#605d42] mt-4">
            Đã có tài khoản?{' '}
            <Link to="/login" className="font-semibold text-[#3b3922] underline hover:text-[#585535] transition">
              Đăng nhập ngay
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
} 
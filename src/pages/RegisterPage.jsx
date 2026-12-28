import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Mail,
  Lock,
  User,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Truck,
  ShieldCheck,
  Headphones,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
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
  const [step, setStep] = useState('FORM'); // 'FORM' | 'OTP'

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(0);
  const otpRefs = useRef([]);

  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');

    if (password !== confirmPassword) {
      setError('Mật khẩu nhập lại không trùng khớp. Vui lòng kiểm tra lại.');
      return;
    }

    setLoading(true);
    try {
      await axiosClient.post('/auth/send-otp', {
        email: email.trim(),
        phone: phone.trim(),
      });
      setStep('OTP');
      setOtpDigits(['', '', '', '', '', '']);
      setCountdown(60);
      setInfoMsg(`Mã OTP 6 số đã được gửi tới ${email.trim()}.`);
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể gửi mã OTP. Vui lòng kiểm tra lại Gmail.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (countdown > 0 || loading) return;
    setError('');
    setLoading(true);
    try {
      await axiosClient.post('/auth/send-otp', {
        email: email.trim(),
        phone: phone.trim(),
      });
      setOtpDigits(['', '', '', '', '', '']);
      setCountdown(60);
      setInfoMsg('Đã gửi lại mã OTP mới vào hộp thư Gmail của bạn.');
      otpRefs.current[0]?.focus();
    } catch (err) {
      setError(err.response?.data?.message || 'Chưa thể gửi lại mã OTP lúc này.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index, value) => {
    const cleanVal = value.replace(/\D/g, '');
    if (!cleanVal) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      return;
    }

    if (cleanVal.length > 1) {
      const chars = cleanVal.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      chars.forEach((ch, idx) => {
        next[idx] = ch;
      });
      setOtpDigits(next);
      const focusIdx = Math.min(chars.length, 5);
      otpRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...otpDigits];
    next[index] = cleanVal;
    setOtpDigits(next);

    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyAndRegister = async (e) => {
    e.preventDefault();
    setError('');
    const otpCode = otpDigits.join('');
    if (otpCode.length !== 6) {
      setError('Vui lòng nhập đầy đủ 6 chữ số OTP từ Gmail.');
      return;
    }

    setLoading(true);
    try {
      await register({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        password,
        otp: otpCode,
      });
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Mã OTP không chính xác hoặc đã hết hạn.');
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

          <div className="text-center mb-3.5">
            <h1 className="font-serif-editorial text-[32px] leading-tight font-bold text-[#47452a]">
              {step === 'FORM' ? 'Đăng ký thành viên' : 'Xác thực Gmail'}
            </h1>
            <p className="text-[12.5px] text-[#6e6b4b] mt-1">
              {step === 'FORM'
                ? 'Tích điểm ưu đãi và theo dõi đơn hoa theo thời gian thực'
                : 'Nhập mã OTP 6 chữ số vừa được gửi vào Gmail của bạn'}
            </p>
          </div>

          {/* Thanh tiến trình 2 bước */}
          <div className="flex items-center justify-center gap-2 mb-3.5 text-[11px] font-medium">
            <span
              className={`px-2.5 py-0.5 rounded-full ${
                step === 'FORM'
                  ? 'bg-[#585535] text-white'
                  : 'bg-[#e6decb] text-[#585535]'
              }`}
            >
              1. Thông tin cá nhân
            </span>
            <span className="w-6 h-[1px] bg-[#d6ccb9]" />
            <span
              className={`px-2.5 py-0.5 rounded-full ${
                step === 'OTP'
                  ? 'bg-[#585535] text-white'
                  : 'bg-[#ebe4d6] text-[#8a8668]'
              }`}
            >
              2. Xác thực OTP
            </span>
          </div>

          {error && (
            <div className="mb-3 bg-red-50/90 border border-red-200 text-red-700 text-xs px-3.5 py-2 rounded-xl">
              {error}
            </div>
          )}
          {infoMsg && !error && (
            <div className="mb-3 bg-[#efe8da] border border-[#d6ccb9] text-[#585535] text-xs px-3.5 py-2 rounded-xl">
              {infoMsg}
            </div>
          )}

          {step === 'FORM' ? (
            <form onSubmit={handleRequestOtp} className="space-y-3">
              {/* Họ và tên */}
              <div className="relative">
                <User className="w-[17px] h-[17px] text-[#6e6b4b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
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
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Địa chỉ Gmail nhận mã xác thực"
                  className="w-full bg-[#fcfaf6] border border-[#e3dacb] focus:border-[#585535] focus:ring-2 focus:ring-[#585535]/15 rounded-xl py-2.5 pl-10 pr-4 text-[13.5px] text-[#3b3922] placeholder-[#9b967e] outline-none transition"
                />
              </div>

              {/* Mật khẩu */}
              <div className="relative">
                <Lock className="w-[17px] h-[17px] text-[#6e6b4b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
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
                <span>{loading ? 'Đang gửi mã OTP...' : 'Nhận mã OTP qua Gmail'}</span>
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyAndRegister} className="space-y-4">
              <div className="bg-[#fcfaf6] border border-[#e3dacb] rounded-2xl p-4 text-center space-y-3">
                <p className="text-xs text-[#605d42]">
                  Nhập 6 chữ số đã gửi đến <strong className="text-[#3b3922]">{email}</strong>
                </p>

                <div className="flex justify-center gap-2">
                  {otpDigits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => (otpRefs.current[index] = el)}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      className="w-10 h-12 sm:w-11 sm:h-12 text-center text-lg font-bold text-[#3b3922] bg-white border border-[#d6ccb9] focus:border-[#585535] focus:ring-2 focus:ring-[#585535]/20 rounded-xl outline-none transition"
                    />
                  ))}
                </div>

                <div className="pt-1">
                  {countdown > 0 ? (
                    <span className="text-[11.5px] text-[#8a8668]">
                      Gửi lại mã sau <strong>{countdown}s</strong>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={loading}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#585535] hover:underline cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Gửi lại mã OTP
                    </button>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#585535] hover:bg-[#464429] disabled:bg-[#99957a] text-white font-medium py-3 rounded-xl text-sm shadow-sm transition cursor-pointer flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{loading ? 'Đang xác thực...' : 'Xác thực & Hoàn tất đăng ký'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep('FORM');
                  setError('');
                  setInfoMsg('');
                }}
                className="w-full text-xs text-[#6e6b4b] hover:text-[#3b3922] flex items-center justify-center gap-1 py-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Quay lại chỉnh sửa thông tin
              </button>
            </form>
          )}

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
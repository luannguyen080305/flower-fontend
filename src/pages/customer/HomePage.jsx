import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BrandLogo from '../../components/BrandLogo';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Cake,
  Gift,
  Heart,
  Feather,
  Flower2,
  Sparkles,
  LayoutGrid,
  ShoppingCart,
  Star,
  MapPin,
  Phone,
  Clock,
  X,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';

const OCCASION_ICONS = {
  BIRTHDAY: Cake,
  OPENING: Gift,
  ANNIVERSARY: Heart,
  SYMPATHY: Feather,
  LOVE: Flower2,
  HOLIDAY: Sparkles,
  OTHER: LayoutGrid,
};

const formatCurrency = (val) => `${Number(val || 0).toLocaleString('vi-VN')}đ`;

// Họa tiết nhành lá trang trí tinh tế
function BotanicalSprig({ className }) {
  return (
    <svg className={className} viewBox="0 0 140 140" fill="none">
      <path
        d="M128 12C92 32 62 66 44 112"
        stroke="#555638"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
      <path d="M98 30C84 18 68 21 63 31C75 35 88 34 98 30Z" fill="#77775A" fillOpacity="0.26" />
      <path d="M78 52C61 44 46 50 43 61C57 62 69 58 78 52Z" fill="#77775A" fillOpacity="0.22" />
      <path d="M60 78C43 73 30 82 29 93C42 92 53 86 60 78Z" fill="#77775A" fillOpacity="0.18" />
      <path d="M107 36C117 50 114 66 104 72C99 59 101 46 107 36Z" fill="#77775A" fillOpacity="0.22" />
      <path d="M85 60C96 73 95 89 85 96C79 83 80 70 85 60Z" fill="#77775A" fillOpacity="0.18" />
    </svg>
  );
}

// Họa tiết trái tim vẽ tay kèm đường lượn nhẹ
function HandDrawnHeart({ className = 'w-8 h-8 inline-block' }) {
  return (
    <svg className={className} viewBox="0 0 64 48" fill="none">
      <path
        d="M6 34C14 36 22 33 28 26C31 22 28 15 23 16C19 17 20 23 25 26C30 29 37 25 39 19C41 13 35 9 31 13C28 16 28 21 31 25C36 31 46 34 58 31"
        stroke="#555638"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function HomePage() {
  const [homeData, setHomeData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [storyModalOpen, setStoryModalOpen] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    axiosClient
      .get('/storefront/home')
      .then((res) => setHomeData(res.data))
      .catch((err) => console.error('Lỗi tải dữ liệu trang chủ:', err))
      .finally(() => setLoading(false));
  }, []);

  const banners = homeData?.banners?.length
    ? homeData.banners
    : [
        {
          id: 1,
          title: 'Mỗi bông hoa,\nmột câu chuyện',
          subtitle: 'Trao hoa bằng sự tận tâm, gửi yêu thương bằng cả trái tim.',
          ctaText: 'Khám phá bộ sưu tập',
          ctaLink: '/products',
          imageUrl: 'https://images.unsplash.com/photo-1563241527-3004b7be0ffd?auto=format&fit=crop&w=1200&q=85',
        },
      ];

  const reviews = homeData?.reviews?.length
    ? homeData.reviews
    : [
        {
          id: 1,
          customerName: 'Minh Anh',
          rating: 5,
          comment: 'Hoa rất đẹp, giao đúng giờ và thái độ nhân viên thật tuyệt vời. Chắc chắn sẽ quay lại!',
        },
      ];

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % banners.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [banners.length]);

  const currentBanner = banners[bannerIndex % banners.length];
  const currentReview = reviews[reviewIndex % reviews.length];

  const mainStory = homeData?.storySections?.[0] || {
    eyebrow: 'OUR STORY',
    title: 'Câu chuyện của Do Florist',
    summary:
      'Chúng tôi tin rằng, mỗi bó hoa đều mang trong mình một câu chuyện – là lời yêu thương, là sự quan tâm, hay đơn giản là một nụ cười.\nVới mong muốn lan tỏa những điều tốt đẹp, Do Florist luôn đồng hành cùng bạn trong từng khoảnh khắc quan trọng của cuộc sống.',
    brandQuote: 'Mỗi bó hoa là một câu chuyện, mỗi món quà là một lời yêu thương.',
    primaryImageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=800&q=85',
    secondaryImageUrl: 'https://images.unsplash.com/photo-1508610048659-a06b669e3321?auto=format&fit=crop&w=800&q=85',
    ctaText: 'Khám phá thêm',
    ctaLink: '/products',
  };

  const featuredProducts = homeData?.featuredProducts || [];

  const storeInfo = homeData?.storeInfo || {
    shopName: 'Do Florist',
    address: '123 Nguyễn Văn Linh, Đà Nẵng',
    hotline: '0901 234 567',
    openingHours: '8:00 - 21:00 (Tất cả các ngày)',
    storeImageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=900&q=85',
  };

  const toggleWishlist = (id) => {
    setWishlistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const titleLines = (currentBanner.title || 'Mỗi bông hoa,\nmột câu chuyện').split('\n');

  return (
    <div className="space-y-10 pb-4">
      {/* ==================== 1. HERO BANNER TRÀN VIỀN ==================== */}
      <section className="relative w-full overflow-hidden bg-gradient-to-r from-[#F5EFE3] via-[#EFE7D6] to-[#E8DDCA] border-b border-[#E8DDCA]">
        <BotanicalSprig className="w-40 h-40 absolute -left-8 top-12 -scale-x-100 pointer-events-none opacity-80 z-10" />

        {/* Ảnh bó hoa lớn tràn phía bên phải & hòa tan viền sang trái */}
        <div className="hidden md:block absolute inset-y-0 right-0 w-[58%] pointer-events-none select-none">
          <img
            src={currentBanner.imageUrl}
            onError={(e) => {
              e.currentTarget.src = '/img/bouquet-login.jpg';
            }}
            alt={currentBanner.title}
            className="w-full h-full object-cover object-center transition-all duration-700"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #EFE7D6 0%, rgba(239,231,214,0.78) 18%, rgba(239,231,214,0) 48%)',
            }}
          />
        </div>

        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-12 sm:py-16 lg:py-20 min-h-[420px] lg:min-h-[470px] flex flex-col justify-between relative z-20">
          <div className="max-w-xl space-y-5 my-auto">
            <h1 className="font-doflorist italic text-4xl sm:text-5xl lg:text-[56px] font-bold text-[#555638] leading-[1.12]">
              {titleLines.map((line, idx) => (
                <span key={idx} className="block">
                  {idx === 1 ? <span className="pl-6 sm:pl-10">{line}</span> : line}
                  {idx === titleLines.length - 1 && (
                    <HandDrawnHeart className="w-10 h-8 inline-block ml-1 -mt-2" />
                  )}
                </span>
              ))}
            </h1>

            <p className="text-xs sm:text-[14.5px] text-[#393A27]/85 max-w-[330px] leading-relaxed pl-1">
              {currentBanner.subtitle}
            </p>

            <div className="pt-1 pl-1">
              <Link
                to={currentBanner.ctaLink || '/products'}
                className="inline-flex items-center gap-2 bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] text-xs sm:text-[13px] font-medium px-6 py-3 rounded-full shadow-sm transition"
              >
                <span>{currentBanner.ctaText || 'Khám phá bộ sưu tập'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Ảnh hiển thị trên màn hình nhỏ (Mobile) */}
          <div className="md:hidden mt-6 rounded-2xl overflow-hidden border border-[#E8DDCA] aspect-[16/10]">
            <img
              src={currentBanner.imageUrl}
              onError={(e) => {
                e.currentTarget.src = '/img/bouquet-login.jpg';
              }}
              alt={currentBanner.title}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Thanh điều khiển đáy Banner: 01 —— 02  03 và nút < > */}
          <div className="pt-8 flex items-center justify-between">
            <div className="flex items-center gap-3 text-xs font-semibold text-[#555638]">
              {banners.map((b, i) => (
                <button
                  key={b.id || i}
                  type="button"
                  onClick={() => setBannerIndex(i)}
                  className="inline-flex items-center gap-2 cursor-pointer"
                >
                  <span className={i === bannerIndex ? 'text-[#393A27] font-bold' : 'text-[#77775A]'}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {i === bannerIndex && <span className="w-8 h-[1.5px] bg-[#555638] inline-block" />}
                </button>
              ))}
            </div>

            {banners.length > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBannerIndex((prev) => (prev - 1 + banners.length) % banners.length)}
                  aria-label="Slide trước"
                  className="w-8 h-8 rounded-full bg-[#FAF6EE]/90 hover:bg-[#555638] text-[#393A27] hover:text-[#F5EFE3] border border-[#E8DDCA] flex items-center justify-center shadow-2xs transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setBannerIndex((prev) => (prev + 1) % banners.length)}
                  aria-label="Slide tiếp theo"
                  className="w-8 h-8 rounded-full bg-[#FAF6EE]/90 hover:bg-[#555638] text-[#393A27] hover:text-[#F5EFE3] border border-[#E8DDCA] flex items-center justify-center shadow-2xs transition cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ==================== 2. 7 DANH MỤC THEO DỊP ==================== */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-4">
          {(homeData?.categories || []).map((cat) => {
            const IconComp = OCCASION_ICONS[cat.iconKey] || Flower2;
            return (
              <Link
                key={cat.id}
                to={`/products?occasion=${encodeURIComponent(cat.slug)}`}
                className="group bg-[#FAF6EE] hover:bg-[#E8DDCA]/75 border border-[#E8DDCA] rounded-2xl py-4 px-3 flex flex-col items-center justify-center gap-2 text-center transition"
              >
                <IconComp className="w-6 h-6 text-[#555638] group-hover:scale-110 transition stroke-[1.35]" />
                <span className="text-xs sm:text-[13px] font-medium text-[#393A27]">
                  {cat.name}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ==================== 3. OUR STORY – CÂU CHUYỆN CỦA DO FLORIST ==================== */}
      <section id="our-story-section" className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="bg-[#EFE7D8] border border-[#E8DDCA] rounded-[24px] p-6 sm:p-8 lg:p-9 relative overflow-hidden">
          <BotanicalSprig className="w-36 h-36 absolute -top-2 -right-2 pointer-events-none opacity-75" />
          <BotanicalSprig className="w-32 h-32 absolute -bottom-4 right-2 rotate-90 pointer-events-none opacity-65" />

          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-7 relative z-10">
            {/* Cột trái: 2 ảnh khung trắng nghiêng kiểu Polaroid */}
            <div className="lg:col-span-4 flex items-center justify-center py-2">
              <div className="relative w-64 sm:w-72 h-52">
                <BotanicalSprig className="w-28 h-28 absolute -top-5 -right-2 pointer-events-none z-0" />
                <div className="w-44 h-46 rounded-xl overflow-hidden border-[4px] border-white shadow-md -rotate-3 bg-[#E8DDCA] relative z-10">
                  <img
                    src={mainStory.primaryImageUrl}
                    onError={(e) => {
                      e.currentTarget.src = '/img/bouquet-login.jpg';
                    }}
                    alt="Cửa hàng Do Florist"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="w-36 h-40 rounded-xl overflow-hidden border-[4px] border-white shadow-lg rotate-3 absolute right-1 bottom-0 bg-[#E8DDCA] z-20">
                  <img
                    src={mainStory.secondaryImageUrl || mainStory.primaryImageUrl}
                    onError={(e) => {
                      e.currentTarget.src = '/img/bouquet-login.jpg';
                    }}
                    alt="Nghệ thuật gói hoa"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Cột giữa: Nội dung câu chuyện */}
            <div className="lg:col-span-5 space-y-3">
              <div className="text-[10.5px] font-bold tracking-[0.22em] uppercase text-[#77775A]">
                {mainStory.eyebrow || 'OUR STORY'}
              </div>
              <h2 className="font-doflorist text-2xl sm:text-[32px] font-bold text-[#393A27] leading-tight">
                Câu chuyện của{' '}
                <span className="italic font-bold text-[#555638] text-3xl sm:text-[36px]">
                  Do Florist
                </span>
              </h2>
              <div className="space-y-2 text-xs sm:text-[13px] text-[#393A27]/85 leading-relaxed">
                {(mainStory.summary || '').split('\n').map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
              <div className="pt-1.5">
                <button
                  type="button"
                  onClick={() => setStoryModalOpen(true)}
                  className="inline-flex items-center gap-2 bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] text-xs font-medium px-5 py-2.5 rounded-full transition cursor-pointer"
                >
                  <span>{mainStory.ctaText || 'Khám phá thêm'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Cột phải: Logo Do Florist hòa nền + Thông điệp thương hiệu */}
            <div className="lg:col-span-3 flex flex-col items-center text-center px-2 space-y-2">
              <BrandLogo className="h-20 w-auto mx-auto" />
              <blockquote className="font-doflorist italic text-base sm:text-[18px] font-semibold text-[#555638] leading-snug">
                “{mainStory.brandQuote || 'Mỗi bó hoa là một câu chuyện, mỗi món quà là một lời yêu thương.'}”
              </blockquote>
              <HandDrawnHeart className="w-14 h-8" />
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 4. SẢN PHẨM NỔI BẬT ==================== */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="hidden sm:block w-24" />
          <div className="flex items-center gap-3.5 mx-auto">
            <span className="w-10 sm:w-20 h-[1px] bg-[#77775A]/45" />
            <h2 className="font-doflorist text-2xl sm:text-[32px] font-bold text-[#393A27] flex items-center gap-2">
              <span>Sản phẩm nổi bật</span>
              <Flower2 className="w-5 h-5 text-[#77775A] stroke-[1.5]" />
            </h2>
            <span className="w-10 sm:w-20 h-[1px] bg-[#77775A]/45" />
          </div>
          <Link
            to="/products"
            className="text-xs font-semibold text-[#555638] hover:text-[#393A27] inline-flex items-center gap-1 shrink-0"
          >
            <span>Xem tất cả</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="text-center py-10 text-xs text-[#77775A]">
            Đang tải các mẫu hoa tươi...
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredProducts.slice(0, 4).map((product) => {
              const liked = wishlistIds.includes(product.id);
              return (
                <div
                  key={product.id}
                  className="group bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-3 flex flex-col justify-between hover:shadow-md transition"
                >
                  <div className="relative aspect-square rounded-xl overflow-hidden bg-[#F5EFE3] mb-3">
                    <Link to={`/products/${product.id}`}>
                      <img
                        src={product.imageUrl}
                        onError={(e) => {
                          e.currentTarget.src = '/img/bouquet-login.jpg';
                        }}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                    </Link>

                    {product.badge && (
                      <span
                        className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold text-white ${
                          product.badge === 'Mới' ? 'bg-[#555638]' : 'bg-[#D97B66]'
                        }`}
                      >
                        {product.badge}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      aria-label="Yêu thích"
                      className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-[#FAF6EE]/90 hover:bg-white flex items-center justify-center text-[#555638] shadow-2xs cursor-pointer"
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          liked ? 'fill-[#D97B66] text-[#D97B66]' : ''
                        }`}
                      />
                    </button>
                  </div>

                  <div className="px-1 pt-0.5 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={`/products/${product.id}`}
                        className="block text-[13.5px] font-semibold text-[#393A27] hover:text-[#555638] truncate"
                      >
                        {product.name}
                      </Link>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-[14.5px] font-bold text-[#B85D3B]">
                          {formatCurrency(product.price)}
                        </span>
                        {product.originalPrice && (
                          <span className="text-[11px] text-[#77775A] line-through">
                            {formatCurrency(product.originalPrice)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Bấm icon giỏ hàng -> chuyển sang trang chi tiết sản phẩm */}
                    <button
                      type="button"
                      onClick={() => navigate(`/products/${product.id}`)}
                      title="Chọn kích thước & lời chúc"
                      className="w-9 h-9 rounded-full bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] flex items-center justify-center shrink-0 transition cursor-pointer"
                    >
                      <ShoppingCart className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ==================== 5. ĐÁNH GIÁ KHÁCH HÀNG & THÔNG TIN CỬA HÀNG ==================== */}
      <section id="store-contact-section" className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Card trái: Khách hàng nói gì về chúng tôi? */}
          <div className="lg:col-span-5 bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-6 sm:p-7 flex flex-col justify-between">
            <div className="space-y-3">
              <h3 className="font-doflorist text-2xl sm:text-[26px] font-bold text-[#393A27]">
                Khách hàng nói gì về chúng tôi?
              </h3>

              <div className="flex items-center gap-1 text-[#E5A93B]">
                {Array.from({ length: currentReview.rating || 5 }).map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-[#E5A93B]" />
                ))}
              </div>

              <p className="text-xs sm:text-[13.5px] italic text-[#393A27]/85 leading-relaxed">
                “{currentReview.comment}”
              </p>

              <div className="text-xs font-bold text-[#393A27]">
                — {currentReview.customerName}
              </div>
            </div>

            <div className="pt-5 flex items-center justify-center gap-2">
              {reviews.map((rev, idx) => (
                <button
                  key={rev.id || idx}
                  type="button"
                  onClick={() => setReviewIndex(idx)}
                  aria-label={`Đánh giá ${idx + 1}`}
                  className={`h-2 rounded-full transition cursor-pointer ${
                    idx === reviewIndex ? 'w-5 bg-[#555638]' : 'w-2 bg-[#E8DDCA]'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Card phải: Ảnh tiệm & Thông tin cửa hàng */}
          <div className="lg:col-span-7 bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 items-center gap-5 relative overflow-hidden">
            <BotanicalSprig className="w-36 h-36 absolute -bottom-3 -right-3 rotate-90 pointer-events-none opacity-65" />

            <div className="sm:col-span-5 h-48 sm:h-full rounded-xl overflow-hidden border border-[#E8DDCA] bg-[#E8DDCA]">
              <img
                src={storeInfo.storeImageUrl}
                onError={(e) => {
                  e.currentTarget.src = '/img/bouquet-login.jpg';
                }}
                alt={storeInfo.shopName}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="sm:col-span-7 space-y-3 relative z-10">
              <h3 className="font-doflorist text-2xl sm:text-[26px] font-bold text-[#393A27]">
                Thông tin cửa hàng
              </h3>

              <ul className="space-y-2.5 text-xs sm:text-[13px] text-[#393A27]/90">
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#555638] shrink-0 mt-0.5" />
                  <span>{storeInfo.address}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#555638] shrink-0" />
                  <a href={`tel:${storeInfo.hotline}`} className="font-semibold hover:underline">
                    {storeInfo.hotline}
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-[#555638] shrink-0" />
                  <span>{storeInfo.openingHours}</span>
                </li>
              </ul>

              <div className="pt-1">
                <a
                  href={`tel:${storeInfo.hotline}`}
                  className="inline-flex items-center gap-2 bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] text-xs font-medium px-5 py-2.5 rounded-full transition"
                >
                  <span>Liên hệ ngay</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== MODAL CÂU CHUYỆN THƯƠNG HIỆU CHI TIẾT ==================== */}
      {storyModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-[#F5EFE3] border border-[#E8DDCA] rounded-[28px] max-w-3xl w-full max-h-[88vh] overflow-y-auto p-6 sm:p-8 shadow-2xl relative space-y-6">
            <button
              type="button"
              onClick={() => setStoryModalOpen(false)}
              className="sticky top-0 float-right p-2 rounded-full bg-[#E8DDCA] text-[#393A27] hover:bg-[#555638] hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <BrandLogo className="h-20 w-auto shrink-0" />
              <div className="space-y-1">
                <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#77775A]">
                  HÀNH TRÌNH & GIÁ TRỊ THƯƠNG HIỆU
                </span>
                <h2 className="font-doflorist text-3xl font-bold text-[#393A27]">
                  Câu chuyện của {storeInfo.shopName}
                </h2>
                <p className="font-doflorist italic text-lg text-[#555638]">
                  “{mainStory.brandQuote || 'Mỗi bó hoa là một câu chuyện, mỗi món quà là một lời yêu thương.'}”
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {(homeData?.storySections || [mainStory]).map((sec, idx) => (
                <div
                  key={sec.id || idx}
                  className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
                >
                  {sec.primaryImageUrl && (
                    <div className="md:col-span-4 aspect-[4/3] rounded-xl overflow-hidden border border-[#E8DDCA]">
                      <img
                        src={sec.primaryImageUrl}
                        onError={(e) => {
                          e.currentTarget.src = '/img/bouquet-login.jpg';
                        }}
                        alt={sec.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className={sec.primaryImageUrl ? 'md:col-span-8 space-y-2' : 'md:col-span-12 space-y-2'}>
                    {sec.eyebrow && (
                      <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#77775A]">
                        {sec.eyebrow}
                      </div>
                    )}
                    <h3 className="font-doflorist text-2xl font-bold text-[#393A27]">
                      {sec.title}
                    </h3>
                    <p className="text-xs text-[#393A27]/85 leading-relaxed">{sec.summary}</p>
                    {sec.detailContent && (
                      <p className="text-xs text-[#77775A] leading-relaxed">{sec.detailContent}</p>
                    )}
                    {sec.ctaLink && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setStoryModalOpen(false);
                            navigate(sec.ctaLink);
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#555638] hover:text-[#393A27] underline cursor-pointer"
                        >
                          <span>{sec.ctaText || 'Chọn một bó hoa ý nghĩa'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap justify-between items-center gap-3 pt-2 border-t border-[#E8DDCA]">
              <span className="text-xs text-[#77775A]">
                Cam kết 100% hoa tươi trong ngày • Giao hỏa tốc 90 phút
              </span>
              <button
                type="button"
                onClick={() => {
                  setStoryModalOpen(false);
                  navigate('/products');
                }}
                className="inline-flex items-center gap-2 bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] text-xs font-semibold px-6 py-2.5 rounded-full transition cursor-pointer"
              >
                <span>Chọn một bó hoa ý nghĩa</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
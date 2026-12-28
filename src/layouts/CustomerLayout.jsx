import { useState, useEffect, useRef } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  User,
  ShoppingCart,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  Truck,
  Sparkles,
  Flower2,
  Gift,
  ArrowRight,
  Package,
  LogOut,
  LogIn,
  LayoutDashboard,
  MapPin,
  Phone,
  MessageCircle,
  Clock,
  Mail,
  ExternalLink,
  Home,
  Tag,
  BookOpen,
  Calendar,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import BrandLogo from '../components/BrandLogo';

const STORE_CONTACT = {
  facebookUrl: 'https://www.facebook.com/share/1FipG2X554/?mibextid=wwXIfr',
  zaloDisplay: '093 4885193',
  phoneHref: 'tel:0934885193',
  zaloUrl: 'https://zalo.me/0934885193',
  address: 'K43/H18/21 Phó Đức Chính, Sơn Trà, Đà Nẵng',
  mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    'K43/H18/21 Phó Đức Chính, Sơn Trà, Đà Nẵng'
  )}`,
  instagramUrl: '',
  tiktokUrl: '',
};

const isRealUrl = (url) =>
  typeof url === 'string' && url.trim() !== '' && url.trim() !== '#';

export function DoFloristLogo({ light = false }) {
  return (
    <BrandLogo
      light={light}
      className={light ? 'h-16 sm:h-20 w-auto mx-auto' : 'h-12 sm:h-14 w-auto'}
    />
  );
}

export default function CustomerLayout() {
  const [filterMeta, setFilterMeta] = useState({
    occasions: [],
    styles: ['Bó hoa', 'Giỏ hoa', 'Hộp hoa', 'Lẵng hoa', 'Bình hoa'],
    flowerTypes: ['Hoa hồng', 'Hướng dương', 'Cẩm tú cầu', 'Tulip', 'Lan hồ điệp'],
  });
  const [storeInfo, setStoreInfo] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState('');

  const { user, isStaff, logout } = useAuth();
  const cartCtx = useCart?.() || {};
  const navigate = useNavigate();
  const location = useLocation();
  const searchBoxRef = useRef(null);
  const accountMenuRef = useRef(null);

  // Đồng bộ badge số lượng theo tài khoản đang đăng nhập
  const totalCartBadge =
    typeof cartCtx.totalItems === 'number'
      ? cartCtx.totalItems
      : Array.isArray(cartCtx.cart)
      ? cartCtx.cart.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0)
      : 0;

  useEffect(() => {
    axiosClient
      .get('/storefront/home')
      .then((res) => {
        setStoreInfo(res.data?.storeInfo || null);
        if (res.data?.categories?.length) {
          setFilterMeta((prev) => ({ ...prev, occasions: res.data.categories }));
        }
      })
      .catch(() => {});

    axiosClient
      .get('/storefront/discovery/filters')
      .then((res) => {
        if (res.data) {
          setFilterMeta((prev) => ({
            occasions: res.data.occasions?.length ? res.data.occasions : prev.occasions,
            styles: res.data.styles?.length ? res.data.styles : prev.styles,
            flowerTypes: res.data.flowerTypes?.length ? res.data.flowerTypes : prev.flowerTypes,
          }));
        }
      })
      .catch(() => {});
  }, []);

  // Instant Search bằng AJAX có debounce & giới hạn độ dài từ khóa
  useEffect(() => {
    const q = searchText.trim().slice(0, 100);
    if (!q) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await axiosClient.get('/storefront/discovery/instant-search', {
          params: { q },
        });
        setSearchResults(Array.isArray(res.data) ? res.data : []);
        setShowDropdown(true);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    setMegaMenuOpen(false);
  }, [location.pathname, location.search]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setShowDropdown(false);
    setMobileMenuOpen(false);
    const safeKeyword = searchText.trim().slice(0, 100);
    navigate(safeKeyword ? `/products?q=${encodeURIComponent(safeKeyword)}` : '/products');
  };

  const handleScrollOrNav = (sectionId) => {
    setMobileMenuOpen(false);
    if (location.pathname === '/') {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    navigate(`/#${sectionId}`);
  };

  const handleLogout = () => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    logout?.();
    navigate('/login');
  };

  const handleSubscribe = async (e) => {
    e.preventDefault();
    setNewsletterMsg('');
    try {
      const res = await axiosClient.post('/storefront/newsletter', { email: newsletterEmail });
      setNewsletterEmail('');
      setNewsletterMsg(res.data?.message || 'Đăng ký nhận ưu đãi thành công!');
    } catch (err) {
      setNewsletterMsg(err.response?.data?.message || 'Vui lòng nhập email hợp lệ.');
    }
  };

  const formatMoney = (v) => `${Number(v || 0).toLocaleString('vi-VN')}đ`;

  const instagramUrl = isRealUrl(storeInfo?.instagramUrl)
    ? storeInfo.instagramUrl.trim()
    : STORE_CONTACT.instagramUrl;
  const tiktokUrl = isRealUrl(storeInfo?.tiktokUrl)
    ? storeInfo.tiktokUrl.trim()
    : STORE_CONTACT.tiktokUrl;

  const socialLinks = [
    {
      label: 'f',
      name: 'Facebook',
      href: STORE_CONTACT.facebookUrl,
    },
    {
      label: 'Zalo',
      name: 'Zalo',
      href: STORE_CONTACT.zaloUrl,
      wide: true,
    },
    ...(isRealUrl(instagramUrl) ? [{ label: 'IG', name: 'Instagram', href: instagramUrl }] : []),
    ...(isRealUrl(tiktokUrl) ? [{ label: 'TT', name: 'TikTok', href: tiktokUrl }] : []),
  ];

  const isPromoRoute = location.pathname === '/products' && location.search.includes('promo=true');
  const isAllProductsRoute = location.pathname.startsWith('/products') && !isPromoRoute;

  const mobileNavItems = [
    {
      label: 'Trang chủ',
      to: '/',
      icon: Home,
      badgeClass: 'bg-emerald-100 text-emerald-700',
      active: location.pathname === '/',
    },
    {
      label: 'Tất cả mẫu hoa',
      to: '/products',
      icon: Flower2,
      badgeClass: 'bg-pink-100 text-pink-600',
      active: isAllProductsRoute,
    },
    {
      label: 'Ưu đãi',
      to: '/products?promo=true',
      icon: Tag,
      badgeClass: 'bg-amber-100 text-amber-700',
      active: isPromoRoute,
    },
    {
      label: 'Tra cứu đơn hàng',
      to: '/track-order',
      icon: Truck,
      badgeClass: 'bg-sky-100 text-sky-700',
      active: location.pathname === '/track-order',
    },
    {
      label: 'Sổ nhắc lịch dịp đặc biệt',
      to: '/occasions',
      icon: Calendar,
      badgeClass: 'bg-rose-100 text-rose-600',
      active: location.pathname.startsWith('/occasions'),
    },
    {
      label: 'Câu chuyện thương hiệu',
      sectionId: 'our-story-section',
      icon: BookOpen,
      badgeClass: 'bg-violet-100 text-violet-700',
    },
    {
      label: 'Liên hệ cửa hàng',
      sectionId: 'store-contact-section',
      icon: Phone,
      badgeClass: 'bg-teal-100 text-teal-700',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F5EFE3] text-[#393A27]">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,600;1,700&display=swap');
        .font-doflorist {
          font-family: 'Cormorant Garamond', Georgia, serif;
        }
      `}</style>

      {/* ==================== HEADER + MEGA MENU ==================== */}
      <header className="sticky top-0 z-40 bg-[#F5EFE3]/95 backdrop-blur-md border-b border-[#E8DDCA]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 h-[74px] flex items-center justify-between gap-4 relative">
          <Link to="/" className="shrink-0 flex items-center">
            <DoFloristLogo />
          </Link>

          {/* Menu giữa */}
          <nav className="hidden lg:flex items-center gap-3.5 xl:gap-6 text-[13px] xl:text-[14px] font-medium text-[#393A27] h-full">
            <Link
              to="/"
              className={`pb-0.5 whitespace-nowrap transition ${
                location.pathname === '/'
                  ? 'border-b-[1.5px] border-[#555638] text-[#393A27] font-semibold'
                  : 'hover:text-[#77775A]'
              }`}
            >
              Trang chủ
            </Link>

            {/* MEGA MENU DANH MỤC (Dịp tặng - Kiểu dáng - Loài hoa) */}
            <div
              className="h-full flex items-center"
              onMouseEnter={() => setMegaMenuOpen(true)}
              onMouseLeave={() => setMegaMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => {
                  setMegaMenuOpen(false);
                  navigate('/products');
                }}
                className={`inline-flex items-center gap-1 py-2 whitespace-nowrap cursor-pointer transition ${
                  location.pathname.startsWith('/products')
                    ? 'border-b-[1.5px] border-[#555638] font-semibold'
                    : 'hover:text-[#77775A]'
                }`}
              >
                <span>Danh mục</span>
                <ChevronDown className={`w-3.5 h-3.5 text-[#77775A] transition-transform ${megaMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {megaMenuOpen && (
                <div className="absolute left-4 right-4 top-[74px] bg-[#FAF6EE] border border-[#E8DDCA] rounded-b-3xl shadow-2xl p-7 z-50">
                  <div className="grid grid-cols-12 gap-6">
                    {/* Cột 1: Theo Dịp tặng */}
                    <div className="col-span-3 space-y-3 border-r border-[#E8DDCA] pr-4">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#555638]">
                        <Gift className="w-4 h-4" />
                        <span>Theo Dịp tặng</span>
                      </div>
                      <ul className="space-y-1.5 text-[13px]">
                        {filterMeta.occasions.map((cat) => (
                          <li key={cat.id || cat.slug}>
                            <Link
                              to={`/products?occasion=${encodeURIComponent(cat.slug)}`}
                              onClick={() => setMegaMenuOpen(false)}
                              className="block py-1 text-[#393A27]/85 hover:text-[#555638] hover:translate-x-1 transition"
                            >
                              Hoa {cat.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Cột 2: Theo Kiểu dáng */}
                    <div className="col-span-3 space-y-3 border-r border-[#E8DDCA] pr-4">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#555638]">
                        <Sparkles className="w-4 h-4" />
                        <span>Theo Kiểu dáng</span>
                      </div>
                      <ul className="space-y-1.5 text-[13px]">
                        {filterMeta.styles.map((style) => (
                          <li key={style}>
                            <Link
                              to={`/products?style=${encodeURIComponent(style)}`}
                              onClick={() => setMegaMenuOpen(false)}
                              className="block py-1 text-[#393A27]/85 hover:text-[#555638] hover:translate-x-1 transition"
                            >
                              {style} nghệ thuật
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Cột 3: Theo Loài hoa */}
                    <div className="col-span-3 space-y-3 border-r border-[#E8DDCA] pr-4">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#555638]">
                        <Flower2 className="w-4 h-4" />
                        <span>Theo Loài hoa</span>
                      </div>
                      <ul className="space-y-1.5 text-[13px]">
                        {filterMeta.flowerTypes.map((flower) => (
                          <li key={flower}>
                            <Link
                              to={`/products?flower=${encodeURIComponent(flower)}`}
                              onClick={() => setMegaMenuOpen(false)}
                              className="block py-1 text-[#393A27]/85 hover:text-[#555638] hover:translate-x-1 transition"
                            >
                              {flower}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Cột 4: Gợi ý Bộ sưu tập nổi bật */}
                    <div className="col-span-3 bg-[#EFE7D8] rounded-2xl p-4 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#77775A]">
                          SMART DISCOVERY
                        </span>
                        <h4 className="font-doflorist text-xl font-bold text-[#393A27]">
                          Bộ sưu tập Hoa tươi trong ngày
                        </h4>
                        <p className="text-xs text-[#393A27]/80 leading-relaxed">
                          Lọc nhanh theo tone màu, ngân sách và thời gian giao hỏa tốc 90 phút.
                        </p>
                      </div>
                      <Link
                        to="/products"
                        onClick={() => setMegaMenuOpen(false)}
                        className="mt-4 inline-flex items-center justify-center gap-1.5 bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] text-xs font-medium py-2.5 px-4 rounded-full transition"
                      >
                        <span>Khám phá tất cả</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* <Link to="/products?promo=true" className="whitespace-nowrap hover:text-[#77775A] transition">
              Ưu đãi
            </Link> */}

            <button
              type="button"
              onClick={() => handleScrollOrNav('our-story-section')}
              className="whitespace-nowrap hover:text-[#77775A] transition cursor-pointer"
            >
              Câu chuyện
            </button>

            <button
              type="button"
              onClick={() => handleScrollOrNav('store-contact-section')}
              className="whitespace-nowrap hover:text-[#77775A] transition cursor-pointer"
            >
              Liên hệ
            </button>

            <Link
              to="/track-order"
              className={`pb-0.5 whitespace-nowrap transition ${
                location.pathname === '/track-order'
                  ? 'border-b-[1.5px] border-[#555638] text-[#393A27] font-semibold'
                  : 'hover:text-[#77775A]'
              }`}
            >
              Tra cứu đơn
            </Link>

            <Link
              to="/occasions"
              className={`pb-0.5 whitespace-nowrap transition ${
                location.pathname.startsWith('/occasions')
                  ? 'border-b-[1.5px] border-[#555638] text-[#393A27] font-semibold'
                  : 'hover:text-[#77775A]'
              }`}
            >
              Nhắc lịch
            </Link>
          </nav>

          {/* Thanh tìm kiếm Instant Search + Tài khoản + Giỏ hàng */}
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <div ref={searchBoxRef} className="relative hidden sm:block w-52 md:w-56 lg:w-48 xl:w-64">
              <form onSubmit={handleSearchSubmit}>
                <input
                  type="text"
                  maxLength={100}
                  value={searchText}
                  onFocus={() => searchText.trim() && setShowDropdown(true)}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Tìm tên hoa, mã SP (VD: DF-HKD)..."
                  className="w-full bg-[#FAF6EE] border border-[#E8DDCA] focus:border-[#555638] rounded-full py-2 pl-4 pr-9 text-xs text-[#393A27] placeholder-[#77775A] outline-none transition"
                />
                <button
                  type="submit"
                  aria-label="Tìm kiếm"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#555638] cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                </button>
              </form>

              {/* DROPDOWN INSTANT SEARCH: Ảnh thu nhỏ + Giá + Thời gian giao dự kiến */}
              {showDropdown && searchText.trim() && (
                <div className="absolute right-0 mt-2 w-88 bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl shadow-2xl p-2.5 z-50 space-y-1.5">
                  {searching ? (
                    <div className="py-4 text-center text-xs text-[#77775A]">
                      Đang tìm mẫu hoa phù hợp...
                    </div>
                  ) : searchResults.length === 0 ? (
                    <div className="py-4 text-center text-xs text-[#77775A]">
                      Không tìm thấy mẫu hoa khớp với “{searchText.trim()}”
                    </div>
                  ) : (
                    <>
                      {searchResults.map((item) => (
                        <Link
                          key={item.id}
                          to={`/products?q=${encodeURIComponent(item.name)}`}
                          onClick={() => setShowDropdown(false)}
                          className="flex items-center gap-3 p-2 rounded-xl hover:bg-[#E8DDCA]/60 transition"
                        >
                          <img
                            src={item.imageUrl}
                            onError={(e) => {
                              e.currentTarget.src = '/img/bouquet-login.jpg';
                            }}
                            alt={item.name}
                            className="w-12 h-12 rounded-xl object-cover border border-[#E8DDCA] shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-semibold text-[#393A27] truncate">
                                {item.name}
                              </span>
                              <span className="text-[10px] text-[#77775A] shrink-0">
                                {item.sku}
                              </span>
                            </div>

                            <div className="mt-0.5 flex items-baseline gap-2">
                              <span className="text-xs font-bold text-[#B85D3B]">
                                {formatMoney(item.price)}
                              </span>
                              {item.originalPrice && (
                                <span className="text-[10.5px] text-[#77775A] line-through">
                                  {formatMoney(item.originalPrice)}
                                </span>
                              )}
                            </div>

                            <div className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] font-medium text-[#555638]">
                              <Truck className="w-3 h-3" />
                              <span>{item.deliveryEstimate || 'Giao hỏa tốc 90p'}</span>
                            </div>
                          </div>
                        </Link>
                      ))}

                      <button
                        type="button"
                        onClick={handleSearchSubmit}
                        className="w-full py-2 text-center text-xs font-semibold text-[#555638] hover:text-[#393A27] border-t border-[#E8DDCA] flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <span>Xem tất cả kết quả cho “{searchText.trim()}”</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Menu nhỏ tài khoản */}
            <div ref={accountMenuRef} className="relative">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                    aria-expanded={accountMenuOpen}
                    aria-haspopup="menu"
                    title={`Xin chào, ${user.fullName || 'Khách hàng'}`}
                    className={`h-9 px-2 rounded-full inline-flex items-center gap-0.5 text-[#393A27] hover:bg-[#E8DDCA]/70 transition cursor-pointer ${
                      accountMenuOpen ? 'bg-[#E8DDCA]/80' : ''
                    }`}
                  >
                    <User className="w-5 h-5 stroke-[1.7]" />
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#77775A] transition-transform ${
                        accountMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {accountMenuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 mt-2 w-64 bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl shadow-2xl p-2 z-50"
                    >
                      <div className="px-3 py-2.5 border-b border-[#E8DDCA] mb-1.5">
                        <div className="text-xs font-bold text-[#393A27] truncate">
                          {user.fullName || 'Khách hàng'}
                        </div>
                        {(user.email || user.phone) && (
                          <div className="text-[11px] text-[#77775A] truncate mt-0.5">
                            {user.email || user.phone}
                          </div>
                        )}
                      </div>

                      <div className="space-y-0.5 text-xs font-medium">
                        <Link
                          to="/account"
                          role="menuitem"
                          onClick={() => setAccountMenuOpen(false)}
                          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition ${
                            location.pathname.startsWith('/account')
                              ? 'bg-[#EFE7D8] text-[#555638] font-semibold'
                              : 'text-[#393A27] hover:bg-[#EFE7D8]/70'
                          }`}
                        >
                          <User className="w-4 h-4 text-[#555638] shrink-0" />
                          <span>Tài khoản và lịch sử mua hàng</span>
                        </Link>

                        <Link
                          to="/my-orders"
                          role="menuitem"
                          onClick={() => setAccountMenuOpen(false)}
                          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition ${
                            location.pathname.startsWith('/my-orders')
                              ? 'bg-[#EFE7D8] text-[#555638] font-semibold'
                              : 'text-[#393A27] hover:bg-[#EFE7D8]/70'
                          }`}
                        >
                          <Package className="w-4 h-4 text-[#555638] shrink-0" />
                          <span>Đơn hàng của tôi</span>
                        </Link>

                        {isStaff && (
                          <Link
                            to="/admin"
                            role="menuitem"
                            onClick={() => setAccountMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[#393A27] hover:bg-[#EFE7D8]/70 transition"
                          >
                            <LayoutDashboard className="w-4 h-4 text-[#555638] shrink-0" />
                            <span>Trang quản trị</span>
                          </Link>
                        )}
                      </div>

                      <div className="border-t border-[#E8DDCA] mt-1.5 pt-1.5">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        >
                          <LogOut className="w-4 h-4 shrink-0" />
                          <span>Đăng xuất</span>
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <Link
                  to="/login"
                  title="Đăng nhập / Đăng ký"
                  className="w-9 h-9 rounded-full hover:bg-[#E8DDCA]/70 flex items-center justify-center text-[#393A27] transition"
                >
                  <User className="w-5 h-5 stroke-[1.7]" />
                </Link>
              )}
            </div>

            {/* Icon giỏ hàng điều hướng thẳng vào trang /cart */}
            <Link
              to="/cart"
              onClick={() => cartCtx.setIsDrawerOpen?.(false)}
              title="Xem trang giỏ hàng"
              className="relative w-9 h-9 rounded-full hover:bg-[#E8DDCA]/70 flex items-center justify-center text-[#393A27] transition"
            >
              <ShoppingCart className="w-5 h-5 stroke-[1.7]" />
              <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#555638] text-[#F5EFE3] text-[10px] font-bold flex items-center justify-center transition-all">
                {totalCartBadge}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-[#393A27] hover:bg-[#E8DDCA]/70"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Menu Mobile */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#FAF6EE] border-t border-[#E8DDCA] px-4 py-4 space-y-3 text-sm max-h-[calc(100vh-74px)] overflow-y-auto shadow-xl">
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="text"
                maxLength={100}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Tìm tên hoa, mã sản phẩm..."
                className="w-full bg-[#F5EFE3] border border-[#E8DDCA] focus:border-[#555638] rounded-full py-2.5 pl-4 pr-10 text-xs outline-none"
              />
              <button type="submit" aria-label="Tìm kiếm" className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#555638]">
                <Search className="w-4 h-4" />
              </button>
            </form>

            <div className="flex flex-col space-y-1 font-medium">
              {mobileNavItems.map((item) => {
                const Icon = item.icon;
                const rowClass = `w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl transition active:scale-[0.99] ${
                  item.active
                    ? 'bg-[#EFE7D8] text-[#393A27] font-semibold'
                    : 'text-[#393A27] hover:bg-[#EFE7D8]/70 active:bg-[#EFE7D8]'
                }`;
                const content = (
                  <>
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${item.badgeClass}`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="truncate">{item.label}</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#77775A]/70 shrink-0" />
                  </>
                );

                return item.to ? (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={rowClass}
                  >
                    {content}
                  </Link>
                ) : (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleScrollOrNav(item.sectionId)}
                    className={`${rowClass} text-left cursor-pointer`}
                  >
                    {content}
                  </button>
                );
              })}

              <div className="border-t border-[#E8DDCA] pt-2.5 mt-2 flex flex-col space-y-1">
                {user ? (
                  <>
                    <Link
                      to="/account"
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl transition ${
                        location.pathname.startsWith('/account')
                          ? 'bg-[#EFE7D8] font-semibold'
                          : 'hover:bg-[#EFE7D8]/70 active:bg-[#EFE7D8]'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                          <User className="w-4 h-4" />
                        </span>
                        <span className="truncate">Tài khoản và lịch sử mua hàng</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#77775A]/70 shrink-0" />
                    </Link>

                    <Link
                      to="/my-orders"
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl transition ${
                        location.pathname.startsWith('/my-orders')
                          ? 'bg-[#EFE7D8] font-semibold'
                          : 'hover:bg-[#EFE7D8]/70 active:bg-[#EFE7D8]'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                          <Package className="w-4 h-4" />
                        </span>
                        <span className="truncate">Đơn hàng của tôi</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#77775A]/70 shrink-0" />
                    </Link>

                    {isStaff && (
                      <Link
                        to="/admin"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl hover:bg-[#EFE7D8]/70 active:bg-[#EFE7D8] transition"
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                            <LayoutDashboard className="w-4 h-4" />
                          </span>
                          <span className="truncate">Trang quản trị</span>
                        </span>
                        <ChevronRight className="w-4 h-4 text-[#77775A]/70 shrink-0" />
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left text-rose-600 font-semibold hover:bg-rose-50 active:bg-rose-100/70 transition cursor-pointer"
                    >
                      <span className="w-8 h-8 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                        <LogOut className="w-4 h-4" />
                      </span>
                      <span>Đăng xuất</span>
                    </button>
                  </>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl hover:bg-[#EFE7D8]/70 active:bg-[#EFE7D8] transition"
                  >
                    <span className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <LogIn className="w-4 h-4" />
                      </span>
                      <span className="font-semibold">Đăng nhập / Đăng ký</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#77775A]/70 shrink-0" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* ==================== NỘI DUNG TRANG ==================== */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* ==================== FOOTER OLIVE ĐẬM (#393A27) ==================== */}
      <footer className="bg-[#393A27] text-[#F5EFE3] mt-14">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 pt-12 pb-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Cột 1: Thương hiệu */}
          <div className="lg:col-span-3 flex flex-col items-center text-center space-y-3 max-w-[260px] mx-auto lg:mx-0">
            <Link to="/" className="inline-flex justify-center w-full">
              <DoFloristLogo light />
            </Link>
            <p className="text-xs text-[#E8DDCA]/85 leading-relaxed">
              {storeInfo?.footerTagline || 'Trao hoa bằng sự tận tâm, gửi yêu thương bằng cả trái tim.'}
            </p>
            <p className="text-[11px] text-[#E8DDCA]/70">
              Đặt hoa tươi tại Sơn Trà, Đà Nẵng
            </p>
          </div>

          {/* Cột 2: Thông tin liên hệ */}
          <div className="lg:col-span-4 space-y-3 text-xs">
            <h3 className="text-[13.5px] font-bold text-[#F5EFE3]">Thông tin liên hệ</h3>
            <ul className="space-y-3 text-[#E8DDCA]/90">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#E8DDCA] shrink-0 mt-0.5" />
                <div>
                  <a
                    href={STORE_CONTACT.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition leading-relaxed inline-flex flex-wrap items-center gap-1"
                  >
                    <span>{STORE_CONTACT.address}</span>
                    <ExternalLink className="w-3 h-3 opacity-75 shrink-0" />
                  </a>
                </div>
              </li>

              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#E8DDCA] shrink-0" />
                <a
                  href={STORE_CONTACT.phoneHref}
                  className="hover:text-white transition"
                >
                  Hotline: <span className="font-semibold text-[#F5EFE3]">{STORE_CONTACT.zaloDisplay}</span>
                </a>
              </li>

              <li className="flex items-center gap-2.5">
                <MessageCircle className="w-4 h-4 text-[#E8DDCA] shrink-0" />
                <a
                  href={STORE_CONTACT.zaloUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition inline-flex items-center gap-1"
                >
                  <span>Zalo tư vấn: <span className="font-semibold text-[#F5EFE3]">{STORE_CONTACT.zaloDisplay}</span></span>
                  <ExternalLink className="w-3 h-3 opacity-75 shrink-0" />
                </a>
              </li>

              <li className="flex items-center gap-2.5">
                <span className="w-4 h-4 rounded-full bg-[#E8DDCA] text-[#393A27] text-[10px] font-bold flex items-center justify-center shrink-0">
                  f
                </span>
                <a
                  href={STORE_CONTACT.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition inline-flex items-center gap-1"
                >
                  <span>Fanpage Facebook {storeInfo?.shopName || 'Do Florist'}</span>
                  <ExternalLink className="w-3 h-3 opacity-75 shrink-0" />
                </a>
              </li>

              {storeInfo?.email && (
                <li className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#E8DDCA] shrink-0" />
                  <a
                    href={`mailto:${storeInfo.email}`}
                    className="hover:text-white transition break-all"
                  >
                    {storeInfo.email}
                  </a>
                </li>
              )}

              {storeInfo?.openHours && (
                <li className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-[#E8DDCA] shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{storeInfo.openHours}</span>
                </li>
              )}
            </ul>
          </div>

          {/* Cột 3: Hỗ trợ khách hàng */}
          <div className="lg:col-span-2 space-y-3 text-xs">
            <h3 className="text-[13.5px] font-bold text-[#F5EFE3]">Hỗ trợ khách hàng</h3>
            <ul className="space-y-2 text-[#E8DDCA]/85">
              <li><Link to="/products" className="hover:text-white transition">Tất cả mẫu hoa</Link></li>
              <li><Link to="/track-order" className="hover:text-white transition">Tra cứu đơn hàng</Link></li>
              <li><Link to="/occasions" className="hover:text-white transition">Sổ nhắc lịch dịp đặc biệt</Link></li>
              {user && (
                <>
                  <li><Link to="/account" className="hover:text-white transition">Tài khoản của tôi</Link></li>
                  <li><Link to="/my-orders" className="hover:text-white transition">Đơn hàng của tôi</Link></li>
                </>
              )}
              {/* <li><Link to="/products" className="hover:text-white transition">Chính sách mua hàng</Link></li>
              <li><Link to="/products" className="hover:text-white transition">Chính sách giao hàng</Link></li>
              <li><Link to="/products" className="hover:text-white transition">Chính sách đổi trả</Link></li> */}
              <li>
                <button
                  type="button"
                  onClick={() => handleScrollOrNav('our-story-section')}
                  className="hover:text-white transition cursor-pointer text-left"
                >
                  Câu chuyện thương hiệu
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleScrollOrNav('our-story-section')}
                  className="hover:text-white transition cursor-pointer text-left"
                >
                  Câu hỏi thường gặp
                </button>
              </li>
            </ul>
          </div>

          {/* Cột 4: Kết nối & Đăng ký nhận ưu đãi */}
          <div className="lg:col-span-3 space-y-5">
            <div className="space-y-3">
              <h3 className="text-[13.5px] font-bold text-[#F5EFE3]">Kết nối với chúng tôi</h3>
              <div className="flex flex-wrap items-center gap-2.5">
                {socialLinks.map((s) => (
                  <a
                    key={s.name}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={s.name}
                    aria-label={s.name}
                    className={`h-9 rounded-full bg-[#F5EFE3] text-[#393A27] hover:bg-[#E8DDCA] text-xs font-bold flex items-center justify-center transition ${
                      s.wide ? 'px-3.5' : 'w-9'
                    }`}
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-[13.5px] font-bold text-[#F5EFE3]">Đăng ký nhận ưu đãi</h3>
              <p className="text-[11px] text-[#E8DDCA]/75 leading-relaxed">
                Nhận thông báo mẫu hoa mới và ưu đãi dịp lễ sớm nhất.
              </p>
              <form onSubmit={handleSubscribe} className="flex items-stretch">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Nhập email của bạn..."
                  className="flex-1 min-w-0 bg-[#F5EFE3] text-[#393A27] placeholder-[#77775A] text-xs px-3.5 py-2.5 rounded-l-md outline-none"
                />
                <button
                  type="submit"
                  aria-label="Đăng ký"
                  className="bg-[#555638] hover:bg-[#77775A] text-[#F5EFE3] px-3.5 rounded-r-md flex items-center justify-center transition cursor-pointer shrink-0"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </form>
              {newsletterMsg && <p className="text-[11px] text-[#E8DDCA]">{newsletterMsg}</p>}
            </div>
          </div>
        </div>

        {/* Thanh bản quyền */}
        <div className="border-t border-[#E8DDCA]/15">
          <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#E8DDCA]/75 text-center sm:text-left">
            <span>© 2026 {storeInfo?.shopName || 'Do Florist'}. All rights reserved.</span>
            <span>{STORE_CONTACT.address} · Zalo: {STORE_CONTACT.zaloDisplay}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
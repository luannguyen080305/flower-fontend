import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Search, PhoneCall, Clock, LayoutDashboard, LogOut } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ onSelectCategory, onSearch }) {
  const [categories, setCategories] = useState([]);
  const [keyword, setKeyword] = useState('');
  const { totalItems, setIsDrawerOpen } = useCart();
  const { user, isStaff, logout } = useAuth();

  useEffect(() => {
    axiosClient.get('/public/categories').then((res) => setCategories(res.data));
  }, []);

  const occasions = categories.filter((c) => c.type === 'OCCASION');
  const designs = categories.filter((c) => c.type === 'DESIGN');
  const flowerTypes = categories.filter((c) => c.type === 'FLOWER_TYPE');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    onSearch(keyword);
  };

  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm border-b border-rose-100">
      {/* Top bar */}
      <div className="bg-rose-600 text-white text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-2">
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> Giao hoa hỏa tốc 90 phút - Miễn phí thiệp & băng rôn
          </span>

          <div className="flex items-center gap-4">
            <span className="hidden sm:flex items-center gap-1 font-medium">
              <PhoneCall className="w-3.5 h-3.5" /> Hotline: 1900 633 045
            </span>

            <Link to="/track" className="hover:underline font-medium">
              Tra cứu đơn
            </Link>

            {user ? (
              <div className="flex items-center gap-2.5">
                <span className="font-semibold">Xin chào, {user.fullName}</span>

                {isStaff && (
                  <Link
                    to="/admin"
                    className="flex items-center gap-1 bg-rose-700 hover:bg-rose-800 px-2.5 py-0.5 rounded font-semibold transition"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" /> Kênh Admin
                  </Link>
                )}

                <button
                  type="button"
                  onClick={logout}
                  className="flex items-center gap-1 bg-white/20 hover:bg-white/30 px-2 py-0.5 rounded text-[11px] transition cursor-pointer"
                >
                  <LogOut className="w-3 h-3" /> Đăng xuất
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="hover:underline font-semibold px-2 py-0.5"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="bg-rose-700 hover:bg-rose-800 px-3 py-0.5 rounded font-semibold transition"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/"
          onClick={() => {
            onSelectCategory('');
            onSearch('');
          }}
          className="text-2xl font-extrabold tracking-tight text-rose-600"
        >
          FLOWER<span className="text-gray-800">CORNER</span>
        </Link>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md relative">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm bó hoa hồng, cúc tana, khai trương..."
            className="w-full pl-4 pr-10 py-2 rounded-full border border-gray-200 focus:outline-none focus:border-rose-500 text-sm"
          />
          <button type="submit" className="absolute right-3 top-2.5 text-gray-400 hover:text-rose-600 cursor-pointer">
            <Search className="w-4 h-4" />
          </button>
        </form>

        {/* Cart Button */}
        <button
          type="button"
          onClick={() => setIsDrawerOpen(true)}
          className="relative flex items-center gap-2 bg-rose-50 hover:bg-rose-100 text-rose-600 px-4 py-2 rounded-full font-medium text-sm transition cursor-pointer"
        >
          <ShoppingBag className="w-5 h-5" />
          <span>Giỏ hàng</span>
          {totalItems > 0 && (
            <span className="bg-rose-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
              {totalItems}
            </span>
          )}
        </button>
      </div>

      {/* Mega Menu 3 chiều */}
      <nav className="border-t border-gray-100 bg-white">
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-6 overflow-x-auto py-2.5 text-sm font-medium text-gray-700">
          <button
            type="button"
            onClick={() => onSelectCategory('')}
            className="hover:text-rose-600 whitespace-nowrap cursor-pointer"
          >
            Tất cả mẫu hoa
          </button>

          {/* Nhóm Dịp Tặng */}
          <div className="flex items-center gap-4 border-l pl-4 border-gray-200">
            <span className="text-xs uppercase text-gray-400 font-semibold">Dịp:</span>
            {occasions.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.slug)}
                className="hover:text-rose-600 whitespace-nowrap cursor-pointer"
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Nhóm Kiểu Dáng */}
          <div className="flex items-center gap-4 border-l pl-4 border-gray-200">
            <span className="text-xs uppercase text-gray-400 font-semibold">Kiểu:</span>
            {designs.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.slug)}
                className="hover:text-rose-600 whitespace-nowrap cursor-pointer"
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Nhóm Loài Hoa */}
          <div className="flex items-center gap-4 border-l pl-4 border-gray-200">
            <span className="text-xs uppercase text-gray-400 font-semibold">Loài hoa:</span>
            {flowerTypes.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.slug)}
                className="hover:text-rose-600 whitespace-nowrap cursor-pointer"
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </nav>
    </header>
  );
}
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Scissors,
  Printer,
  Flower2,
  Gift,
  Users,
  Boxes,
  HeartHandshake,
  Truck,
  Ticket,
  CreditCard,
  BarChart3,
  UserCog,
  Sparkles,
  LogOut,
  Menu,
  X,
  Store,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/admin', label: 'Dashboard tổng quan', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Quản lý đơn hàng', icon: ShoppingBag },
  { to: '/admin/florist-workflow', label: 'Xưởng hoa (Florist)', icon: Scissors },
  { to: '/admin/print', label: 'In phiếu & Thiệp', icon: Printer },
  { to: '/admin/products', label: 'Sản phẩm & Danh mục', icon: Flower2 },
  { to: '/admin/gift-options', label: 'Kích thước & Quà kèm', icon: Gift },
  { to: '/admin/inventory', label: 'Kho hoa & Nguyên liệu', icon: Boxes },
  { to: '/admin/customers', label: 'Khách hàng (CRM)', icon: HeartHandshake },
  // { to: '/admin/staff', label: 'Điều phối nhân viên', icon: Users },
  { to: '/admin/shipping', label: 'Giao nhận (Shipping)', icon: Truck },
  { to: '/admin/promotions', label: 'Voucher & Flash Sale', icon: Ticket },
  { to: '/admin/payments', label: 'Quản lý thanh toán', icon: CreditCard },
  { to: '/admin/reports', label: 'Báo cáo & Thống kê', icon: BarChart3 },
  { to: '/admin/users', label: 'Tài khoản & Phân quyền', icon: UserCog },
  { to: '/admin/storefront-cms', label: 'Nội dung Trang chủ', icon: Sparkles },
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#efe7da] text-[#3b3922] flex">
      {/* Overlay mobile */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/30 z-30 lg:hidden"
        />
      )}

      {/* SIDEBAR TRÁI (Ghim cố định & trượt theo màn hình khi cuộn) */}
      <aside
        className={`fixed lg:sticky inset-y-0 lg:top-0 left-0 z-40 w-64 lg:h-screen shrink-0 bg-[#f8f3eb] border-r border-[#e3dacb] flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Thương hiệu */}
        <div className="h-20 px-6 border-b border-[#e3dacb] flex items-center justify-between shrink-0">
          <Link to="/admin" className="flex flex-col">
            <span className="font-serif-editorial italic text-2xl font-bold text-[#585535] leading-none">
              Do Florist
            </span>
            <span className="text-[11px] uppercase tracking-widest text-[#7a7656] mt-1">
              Admin Workspace
            </span>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-[#585535] p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Menu điều hướng (Cuộn độc lập nếu danh sách dài) */}
        <nav className="flex-1 px-3.5 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition ${
                    isActive
                      ? 'bg-[#585535] text-white shadow-xs'
                      : 'text-[#555236] hover:bg-[#ebe3d3]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Thông tin Admin & Đăng xuất (Luôn ghim ở đáy sidebar) */}
        <div className="p-4 border-t border-[#e3dacb] space-y-2.5 shrink-0 bg-[#f8f3eb]">
          <Link
            to="/"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[#d6ccb9] bg-[#fcfaf6] hover:bg-[#efe7da] text-xs font-medium text-[#585535] transition"
          >
            <Store className="w-3.5 h-3.5" />
            <span>Xem trang cửa hàng</span>
          </Link>

          <div className="flex items-center justify-between bg-[#efe7da]/80 rounded-xl px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#3b3922] truncate">
                {user?.fullName || 'Quản trị viên'}
              </p>
              <p className="text-[11px] text-[#6e6b4b]">
                Vai trò: {user?.role || 'ADMIN'}
              </p>
            </div>
            <button
              onClick={handleLogout}
              title="Đăng xuất"
              className="p-1.5 rounded-lg text-[#6e6b4b] hover:text-red-700 hover:bg-red-50 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* KHU VỰC NỘI DUNG CHÍNH */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar trên Mobile */}
        <header className="lg:hidden sticky top-0 z-20 h-14 bg-[#f8f3eb] border-b border-[#e3dacb] px-4 flex items-center justify-between">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg text-[#585535] hover:bg-[#efe7da]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-serif-editorial italic text-xl font-bold text-[#585535]">
            Do Florist Admin
          </span>
          <div className="w-9" />
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
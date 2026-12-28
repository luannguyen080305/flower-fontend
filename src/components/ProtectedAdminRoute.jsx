import { Navigate, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProtectedAdminRoute({ children }) {
  const { user, isStaff } = useAuth();

  // Chưa đăng nhập -> đẩy về trang /login
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Đã đăng nhập nhưng là tài khoản CUSTOMER -> chặn quyền truy cập
  if (!isStaff) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-md border text-center space-y-4">
          <div className="w-14 h-14 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-extrabold text-gray-800">Không có quyền truy cập</h2>
          <p className="text-sm text-gray-500">
            Tài khoản <strong>{user.fullName}</strong> đang ở vai trò <strong>Khách hàng</strong>, không thể truy cập vào bảng điều phối Quản trị viên.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link
              to="/"
              className="bg-rose-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              Về trang Cửa hàng
            </Link>
            <Link
              to="/login"
              className="bg-gray-100 text-gray-700 px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              Đổi tài khoản Admin
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { CartProvider } from "./context/CartContext";
import { AuthProvider } from "./context/AuthContext";
import CartDrawer from "./components/CartDrawer";
import CustomerLayout from "./layouts/CustomerLayout";
import HomePage from "./pages/customer/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import CustomerOrderReviewPage from "./pages/CustomerOrderReviewPage";
import AdminRoute from "./components/AdminRoute";
import AdminLayout from "./layouts/AdminLayout";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import LiveOrderBoard from "./pages/admin/LiveOrderBoard";
import FloristWorkflowPage from "./pages/admin/FloristWorkflowPage";
import OrderPrintPage from "./pages/admin/OrderPrintPage";
import ProductManagementPage from "./pages/admin/ProductManagementPage";
import InventoryManagementPage from "./pages/admin/InventoryManagementPage";
import CustomerManagementPage from "./pages/admin/CustomerManagementPage";
import ShippingManagementPage from "./pages/admin/ShippingManagementPage";
import VoucherFlashSalePage from "./pages/admin/VoucherFlashSalePage";
import PaymentManagementPage from "./pages/admin/PaymentManagementPage";
import ReportsPage from "./pages/admin/ReportsPage";
import UserRoleProfilePage from "./pages/admin/UserRoleProfilePage";
import AdminGiftOptionsPage from "./pages/admin/AdminGiftOptionsPage";
import StorefrontCmsPage from "./pages/admin/StorefrontCmsPage";
import ProductsPage from "./pages/customer/ProductsPage";
import ProductDetailPage from "./pages/customer/ProductDetailPage";
import CartPage from "./pages/customer/CartPage";
import CheckoutPage from "./pages/customer/CheckoutPage";
import MyOrdersPage from "./pages/customer/MyOrdersPage";
import TrackOrderPage from "./pages/customer/TrackOrderPage";
import OccasionsPage from "./pages/customer/OccasionsPage";
import UnsubscribeOccasionsPage from "./pages/customer/UnsubscribeOccasionsPage";
import AccountPage from './pages/customer/AccountPage';
export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <CartDrawer />
          <Routes>
            {/* Khu vực Khách hàng (Storefront Do Florist) */}
            <Route element={<CustomerLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/products/:id" element={<ProductDetailPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/my-orders" element={<MyOrdersPage />} />
              <Route path="/track-order" element={<TrackOrderPage />} />
              <Route path="/occasions" element={<OccasionsPage />} />
<Route path="/occasions/unsubscribe" element={<UnsubscribeOccasionsPage />}
 />
               <Route path="/account" element={<AccountPage />} />

            </Route>

            {/* Xác thực tài khoản */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Route công khai cho khách duyệt ảnh thành phẩm */}
            <Route
              path="/review-order/:token"
              element={<CustomerOrderReviewPage />}
            />

            {/* Khu vực quản trị & xưởng hoa */}
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminLayout />
                </AdminRoute>
              }
            >
              <Route index element={<AdminDashboardPage />} />
              <Route path="orders" element={<LiveOrderBoard />} />
              <Route
                path="florist-workflow"
                element={<FloristWorkflowPage />}
              />
              <Route path="print" element={<OrderPrintPage />} />
              <Route path="products" element={<ProductManagementPage />} />
              <Route path="inventory" element={<InventoryManagementPage />} />
              <Route path="customers" element={<CustomerManagementPage />} />
              <Route path="shipping" element={<ShippingManagementPage />} />
              <Route path="promotions" element={<VoucherFlashSalePage />} />
              <Route path="payments" element={<PaymentManagementPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="users" element={<UserRoleProfilePage />} />
              <Route path="storefront-cms" element={<StorefrontCmsPage />} />
              <Route path="gift-options" element={<AdminGiftOptionsPage />} />
            </Route>

            {/* Kiểm soát đường dẫn không hợp lệ */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}
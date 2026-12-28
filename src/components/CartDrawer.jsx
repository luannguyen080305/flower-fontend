import { X, Plus, Minus, ShoppingBag, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';

const FALLBACK_FLOWER_SVG =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200' viewBox='0 0 200 200'><rect width='200' height='200' fill='%23EFE7D8'/><circle cx='100' cy='88' r='26' fill='%23D5C7AE'/><circle cx='100' cy='88' r='10' fill='%23555638'/><path d='M100 114 L100 155 M100 135 Q82 125 78 115 M100 140 Q118 130 122 120' stroke='%23555638' stroke-width='4' fill='none' stroke-linecap='round'/></svg>";

export default function CartDrawer() {
  const { cart, updateQuantity, totalAmount, isDrawerOpen, setIsDrawerOpen } = useCart();
  const navigate = useNavigate();

  if (!isDrawerOpen) return null;

  return (
    <div
      onClick={() => setIsDrawerOpen(false)}
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col"
      >
        <div className="p-4 border-b flex items-center justify-between">
          <h2 className="font-bold text-lg flex items-center gap-2 text-gray-800">
            <ShoppingBag className="w-5 h-5 text-rose-600" /> Giỏ hàng của bạn
          </h2>
          <button
            type="button"
            onClick={() => setIsDrawerOpen(false)}
            className="p-1.5 hover:bg-gray-100 rounded-full cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {cart.length === 0 ? (
            <p className="text-center text-gray-400 mt-20">Chưa có mẫu hoa nào trong giỏ.</p>
          ) : (
            cart.map((item, idx) => {
              const unitPrice = Number(
                item.unitPrice ?? item.flowerUnitPrice ?? item.price ?? 0
              );
              const sizeLabel = item.variantName || item.sizeName || 'Tiêu chuẩn';

              return (
                <div
                  key={item.cartItemKey || `${item.productId}-${sizeLabel}-${idx}`}
                  className="flex gap-3 border-b pb-3"
                >
                  <img
                    src={item.thumbnailUrl || item.imageUrl || FALLBACK_FLOWER_SVG}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_FLOWER_SVG;
                    }}
                    alt={item.name}
                    className="w-20 h-20 object-cover rounded-lg shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-sm text-gray-800 line-clamp-1">
                      {item.name}
                    </h4>
                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded inline-block mt-0.5">
                      Size: {sizeLabel}
                    </span>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-bold text-rose-600 text-sm">
                        {(unitPrice * Number(item.quantity || 1)).toLocaleString('vi-VN')}đ
                      </span>
                      <div className="flex items-center border rounded-lg">
                        <button
                          type="button"
                          onClick={() => updateQuantity(idx, -1)}
                          className="p-1 hover:bg-gray-100 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(idx, 1)}
                          className="p-1 hover:bg-gray-100 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-4 border-t bg-gray-50 space-y-3">
            <div className="flex justify-between font-bold text-base">
              <span>Tạm tính:</span>
              <span className="text-rose-600">{totalAmount.toLocaleString('vi-VN')}đ</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsDrawerOpen(false);
                navigate('/cart');
              }}
              className="w-full bg-rose-600 hover:bg-rose-700 text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <span>Đặt hoa hỏa tốc ngay</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
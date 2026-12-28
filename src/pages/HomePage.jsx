import { useState, useEffect } from 'react';
import { Zap, ShoppingCart, Camera } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useCart } from '../context/CartContext';

export default function HomePage({ selectedCategory, searchKeyword }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToCart } = useCart();

  useEffect(() => {
    setLoading(true);
    axiosClient
      .get('/public/products', {
        params: { category: selectedCategory, keyword: searchKeyword },
      })
      .then((res) => {
        const raw = res.data;
        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.content)
          ? raw.content
          : Array.isArray(raw?.data)
          ? raw.data
          : [];
        setProducts(list);
      })
      .catch((err) => {
        console.error('Lỗi tải danh sách sản phẩm:', err);
        setProducts([]);
      })
      .finally(() => setLoading(false));
  }, [selectedCategory, searchKeyword]);

  const safeProducts = Array.isArray(products) ? products : [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-8">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-rose-500 to-pink-500 rounded-2xl p-8 text-white flex flex-col md:flex-row items-center justify-between shadow-md">
        <div className="space-y-3 max-w-xl">
          <span className="inline-flex items-center gap-1 bg-white/20 text-xs font-semibold px-3 py-1 rounded-full">
            <Zap className="w-3.5 h-3.5" /> ĐIỆN HOA SIÊU TỐC 90 PHÚT
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold leading-tight">
            Gửi Trao Yêu Thương – Duyệt Ảnh Hoa Thực Tế Trước Khi Giao
          </h1>
          <p className="text-rose-100 text-sm">
            Nhập mã <strong className="bg-white text-rose-600 px-2 py-0.5 rounded">CHAO50</strong> giảm ngay 50.000đ cho đơn hàng đầu tiên.
          </p>
        </div>
      </div>

      {/* Product Grid */}
      <div>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold text-gray-800">
            {selectedCategory ? `Danh mục: ${selectedCategory}` : 'Mẫu Hoa Nổi Bật Hôm Nay'}
          </h2>
          <span className="text-sm text-gray-500">{safeProducts.length} sản phẩm</span>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-400">Đang tải danh sách hoa...</div>
        ) : safeProducts.length === 0 ? (
          <div className="text-center py-12 text-gray-500 bg-white rounded-2xl border border-gray-100">
            Chưa tải được danh sách mẫu hoa. Hãy kiểm tra Backend Spring Boot đang chạy ở cổng 8081.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {safeProducts.map((product) => {
              const hasSale = product.salePrice && product.salePrice < product.price;
              const discountPercent = hasSale
                ? Math.round(((product.price - product.salePrice) / product.price) * 100)
                : 0;

              return (
                <div
                  key={product.id}
                  className="group bg-white rounded-2xl border border-gray-100 shadow-xs hover:shadow-lg transition overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-square overflow-hidden bg-gray-100">
                    <img
                      src={product.thumbnailUrl}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    {hasSale && (
                      <span className="absolute top-3 left-3 bg-rose-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                        -{discountPercent}%
                      </span>
                    )}
                    <span className="absolute bottom-2.5 left-2.5 bg-white/90 backdrop-blur-xs text-gray-700 text-[11px] font-medium px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Camera className="w-3 h-3 text-rose-500" /> Gửi ảnh duyệt trước
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <h3 className="font-semibold text-gray-800 group-hover:text-rose-600 transition line-clamp-1">
                        {product.name}
                      </h3>
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2">{product.description}</p>
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-extrabold text-rose-600">
                          {(hasSale ? product.salePrice : product.price).toLocaleString('vi-VN')}đ
                        </span>
                        {hasSale && (
                          <span className="text-xs text-gray-400 line-through">
                            {product.price.toLocaleString('vi-VN')}đ
                          </span>
                        )}
                      </div>

                      <button
                        onClick={() => addToCart(product)}
                        className="w-full bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white font-semibold py-2 rounded-xl text-sm flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <ShoppingCart className="w-4 h-4" /> Đặt nhanh
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
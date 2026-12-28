import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Search,
  SlidersHorizontal,
  X,
  Heart,
  ShoppingCart,
  Truck,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Flower2,
} from "lucide-react";
import axiosClient from "../../api/axiosClient";

const formatCurrency = (val) => `${Number(val || 0).toLocaleString("vi-VN")}đ`;

const FALLBACK_IMAGE = "/img/bouquet-login.jpg";

const BACKEND_ORIGIN = (() => {
  const base = axiosClient?.defaults?.baseURL || "";
  if (/^https?:\/\//i.test(base)) {
    try {
      return new URL(base).origin;
    } catch {
      return "";
    }
  }
  return "";
})();

const resolveImageUrl = (rawUrl) => {
  if (typeof rawUrl !== "string") return FALLBACK_IMAGE;
  const url = rawUrl.trim();
  if (!url || url === "null" || url === "undefined") return FALLBACK_IMAGE;
  if (/^(https?:\/\/|data:image\/|blob:)/i.test(url)) return url;
  if (/^[a-zA-Z]:[\\/]/.test(url) || url.startsWith("file://")) {
    return FALLBACK_IMAGE;
  }
  if (url.startsWith("/uploads/") || url.startsWith("/api/")) {
    return `${BACKEND_ORIGIN}${url}`;
  }
  if (url.startsWith("uploads/")) {
    return `${BACKEND_ORIGIN}/${url}`;
  }
  return url.startsWith("/") ? url : `/${url}`;
};

function ProductImage({ src, alt, className }) {
  const [imgSrc, setImgSrc] = useState(() => resolveImageUrl(src));
  const [failedAll, setFailedAll] = useState(false);

  useEffect(() => {
    setImgSrc(resolveImageUrl(src));
    setFailedAll(false);
  }, [src]);

  if (failedAll || !imgSrc) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-[#EFE7D8] text-[#77775A]">
        <Flower2 className="w-8 h-8 stroke-[1.4]" />
        <span className="text-[10.5px]">Chưa có ảnh</span>
      </div>
    );
  }

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading="lazy"
      onError={() => {
        if (imgSrc !== FALLBACK_IMAGE) {
          setImgSrc(FALLBACK_IMAGE);
        } else {
          setFailedAll(true);
        }
      }}
      className={className}
    />
  );
}

const PRICE_PRESETS = [
  { label: "Dưới 400.000đ", min: "", max: "400000" },
  { label: "400.000đ – 600.000đ", min: "400000", max: "600000" },
  { label: "600.000đ – 1.000.000đ", min: "600000", max: "1000000" },
  { label: "Trên 1.000.000đ", min: "1000000", max: "" },
];

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  // Metadata bộ lọc từ server
  const [meta, setMeta] = useState({
    occasions: [],
    styles: ["Bó hoa", "Giỏ hoa", "Hộp hoa", "Lẵng hoa", "Bình hoa"],
    flowerTypes: [
      "Hoa hồng",
      "Hướng dương",
      "Cẩm tú cầu",
      "Tulip",
      "Lan hồ điệp",
    ],
    colorTones: [
      { name: "Hồng pastel", hex: "#F2B5C4" },
      { name: "Đỏ quyến rũ", hex: "#B8333A" },
      { name: "Vàng rực rỡ", hex: "#E5A93B" },
      { name: "Trắng tinh khôi", hex: "#F8F6F0" },
      { name: "Xanh thanh mát", hex: "#7CA5C4" },
    ],
  });

  // Trạng thái bộ lọc đọc từ URL
  const [keywordInput, setKeywordInput] = useState(searchParams.get("q") || "");
  const [minPriceInput, setMinPriceInput] = useState(
    searchParams.get("minPrice") || "",
  );
  const [maxPriceInput, setMaxPriceInput] = useState(
    searchParams.get("maxPrice") || "",
  );

  const occasion = searchParams.get("occasion") || "";
  const style = searchParams.get("style") || "";
  const flower = searchParams.get("flower") || "";
  const color = searchParams.get("color") || "";
  const inStock = searchParams.get("inStock") === "true";
  const promo =
    searchParams.get("promo") === "true" || searchParams.get("tag") === "PROMO";
  const express = searchParams.get("express") === "true";
  const sort = searchParams.get("sort") || "popular";
  const page = Math.max(0, Number(searchParams.get("page") || 0));

  // Dữ liệu danh sách sản phẩm trả về từ máy chủ
  const [products, setProducts] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState([]);

  // Đồng bộ input khi URL thay đổi từ Mega Menu hoặc Instant Search
  useEffect(() => {
    setKeywordInput(searchParams.get("q") || "");
    setMinPriceInput(searchParams.get("minPrice") || "");
    setMaxPriceInput(searchParams.get("maxPrice") || "");
  }, [searchParams]);

  // Tải metadata bộ lọc 1 lần
  useEffect(() => {
    axiosClient
      .get("/storefront/discovery/filters")
      .then((res) => {
        if (res.data) {
          setMeta((prev) => ({
            occasions: res.data.occasions?.length
              ? res.data.occasions
              : prev.occasions,
            styles: res.data.styles?.length ? res.data.styles : prev.styles,
            flowerTypes: res.data.flowerTypes?.length
              ? res.data.flowerTypes
              : prev.flowerTypes,
            colorTones: res.data.colorTones?.length
              ? res.data.colorTones
              : prev.colorTones,
          }));
        }
      })
      .catch(() => {});
  }, []);

  // Cập nhật tham số URL mà không reload trang
  const updateParams = useCallback(
    (updates) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(updates).forEach(([k, v]) => {
        if (v === "" || v === null || v === undefined || v === false) {
          next.delete(k);
        } else {
          next.set(k, String(v));
        }
      });
      if (!("page" in updates)) {
        next.delete("page");
      }
      next.delete("tag");
      setSearchParams(next);
    },
    [searchParams, setSearchParams],
  );

  // Gọi AJAX lấy danh sách sản phẩm từ Backend
  useEffect(() => {
    let active = true;
    setLoading(true);

    const params = {
      q: (searchParams.get("q") || "").slice(0, 100) || undefined,
      occasion: occasion || undefined,
      style: style || undefined,
      flower: flower || undefined,
      color: color || undefined,
      minPrice: searchParams.get("minPrice") || undefined,
      maxPrice: searchParams.get("maxPrice") || undefined,
      inStock: inStock || undefined,
      promo: promo || undefined,
      express: express || undefined,
      sort,
      page,
      size: 12,
    };

    axiosClient
      .get("/storefront/discovery/products", { params })
      .then((res) => {
        if (!active) return;
        setProducts(res.data?.items || []);
        setTotalItems(res.data?.totalItems || 0);
        setTotalPages(res.data?.totalPages || 0);
      })
      .catch((err) => {
        console.error("Lỗi tải danh sách sản phẩm:", err);
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    searchParams,
    occasion,
    style,
    flower,
    color,
    inStock,
    promo,
    express,
    sort,
    page,
  ]);

  // Debounce gõ tìm kiếm tức thì trong trang danh sách
  useEffect(() => {
    const currentUrlQ = searchParams.get("q") || "";
    if (keywordInput === currentUrlQ) return;
    const timer = setTimeout(() => {
      updateParams({ q: keywordInput.trim().slice(0, 100) });
    }, 350);
    return () => clearTimeout(timer);
  }, [keywordInput, searchParams, updateParams]);

  const handleApplyPriceRange = (e) => {
    e.preventDefault();
    const min = minPriceInput ? Math.max(0, Number(minPriceInput)) : "";
    const max = maxPriceInput ? Math.max(0, Number(maxPriceInput)) : "";
    updateParams({ minPrice: min, maxPrice: max });
  };

  const handleResetAll = () => {
    setKeywordInput("");
    setMinPriceInput("");
    setMaxPriceInput("");
    setSearchParams({});
  };

  const toggleWishlist = (id) => {
    setWishlistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const activeFilterCount =
    (occasion ? 1 : 0) +
    (style ? 1 : 0) +
    (flower ? 1 : 0) +
    (color ? 1 : 0) +
    (minPriceInput || maxPriceInput ? 1 : 0) +
    (inStock ? 1 : 0) +
    (promo ? 1 : 0) +
    (express ? 1 : 0);

  // Nội dung cột Bộ lọc (dùng chung cho Sidebar Desktop & Drawer Mobile)
  const renderFilterContent = () => (
    <div className="space-y-6 text-xs">
      {/* 1. Tình trạng có thể đặt */}
      <div className="space-y-2.5">
        <h3 className="font-bold text-[13px] text-[#393A27] uppercase tracking-wider">
          Tình trạng đặt hàng
        </h3>
        <label className="flex items-center gap-2.5 cursor-pointer text-[#393A27]/90">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => updateParams({ inStock: e.target.checked })}
            className="accent-[#555638] w-4 h-4 rounded"
          />
          <span>Sẵn hoa giao ngay (Còn hàng)</span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer text-[#393A27]/90">
          <input
            type="checkbox"
            checked={express}
            onChange={(e) => updateParams({ express: e.target.checked })}
            className="accent-[#555638] w-4 h-4 rounded"
          />
          <span>Giao hỏa tốc 90 phút</span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer text-[#393A27]/90">
          <input
            type="checkbox"
            checked={promo}
            onChange={(e) => updateParams({ promo: e.target.checked })}
            className="accent-[#555638] w-4 h-4 rounded"
          />
          <span>Đang có ưu đãi giảm giá</span>
        </label>
      </div>

      <hr className="border-[#E8DDCA]" />

      {/* 2. Khoảng giá */}
      <div className="space-y-3">
        <h3 className="font-bold text-[13px] text-[#393A27] uppercase tracking-wider">
          Khoảng giá
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {PRICE_PRESETS.map((preset) => {
            const active =
              (searchParams.get("minPrice") || "") === preset.min &&
              (searchParams.get("maxPrice") || "") === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  updateParams({ minPrice: preset.min, maxPrice: preset.max })
                }
                className={`px-2.5 py-1.5 rounded-full border text-[11px] transition cursor-pointer ${
                  active
                    ? "bg-[#555638] text-[#F5EFE3] border-[#555638] font-semibold"
                    : "bg-[#F5EFE3] text-[#393A27] border-[#E8DDCA] hover:border-[#555638]"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleApplyPriceRange} className="space-y-2 pt-1">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="0"
              step="10000"
              value={minPriceInput}
              onChange={(e) => setMinPriceInput(e.target.value)}
              placeholder="Từ (đ)"
              className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-2.5 py-2 text-xs outline-none focus:border-[#555638]"
            />
            <input
              type="number"
              min="0"
              step="10000"
              value={maxPriceInput}
              onChange={(e) => setMaxPriceInput(e.target.value)}
              placeholder="Đến (đ)"
              className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-2.5 py-2 text-xs outline-none focus:border-[#555638]"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2 rounded-xl bg-[#EFE7D8] hover:bg-[#555638] text-[#393A27] hover:text-[#F5EFE3] font-semibold transition cursor-pointer"
          >
            Áp dụng mức giá
          </button>
        </form>
      </div>

      <hr className="border-[#E8DDCA]" />

      {/* 3. Tone màu */}
      <div className="space-y-2.5">
        <h3 className="font-bold text-[13px] text-[#393A27] uppercase tracking-wider">
          Tone màu hoa
        </h3>
        <div className="space-y-1.5">
          {meta.colorTones.map((c) => {
            const selected = color === c.name;
            return (
              <button
                key={c.name}
                type="button"
                onClick={() => updateParams({ color: selected ? "" : c.name })}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-left transition cursor-pointer ${
                  selected
                    ? "bg-[#EFE7D8] border-[#555638] font-semibold text-[#393A27]"
                    : "bg-[#F5EFE3]/60 border-transparent hover:border-[#E8DDCA]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className="w-4 h-4 rounded-full border border-[#393A27]/25 shrink-0"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span>{c.name}</span>
                </span>
                {selected && (
                  <span className="text-[10px] text-[#555638]">✓</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <hr className="border-[#E8DDCA]" />

      {/* 4. Dịp tặng */}
      <div className="space-y-2">
        <h3 className="font-bold text-[13px] text-[#393A27] uppercase tracking-wider">
          Dịp tặng
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {meta.occasions.map((cat) => {
            const selected = occasion === cat.slug;
            return (
              <button
                key={cat.id || cat.slug}
                type="button"
                onClick={() =>
                  updateParams({ occasion: selected ? "" : cat.slug })
                }
                className={`px-3 py-1.5 rounded-full border text-[11.5px] transition cursor-pointer ${
                  selected
                    ? "bg-[#555638] text-[#F5EFE3] border-[#555638] font-semibold"
                    : "bg-[#F5EFE3] text-[#393A27] border-[#E8DDCA] hover:border-[#555638]"
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </div>

      <hr className="border-[#E8DDCA]" />

      {/* 5. Kiểu dáng */}
      <div className="space-y-2">
        <h3 className="font-bold text-[13px] text-[#393A27] uppercase tracking-wider">
          Kiểu dáng thiết kế
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {meta.styles.map((st) => {
            const selected = style === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => updateParams({ style: selected ? "" : st })}
                className={`px-3 py-1.5 rounded-full border text-[11.5px] transition cursor-pointer ${
                  selected
                    ? "bg-[#555638] text-[#F5EFE3] border-[#555638] font-semibold"
                    : "bg-[#F5EFE3] text-[#393A27] border-[#E8DDCA] hover:border-[#555638]"
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>
      </div>

      <hr className="border-[#E8DDCA]" />

      {/* 6. Loài hoa */}
      <div className="space-y-2">
        <h3 className="font-bold text-[13px] text-[#393A27] uppercase tracking-wider">
          Loài hoa chủ đạo
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {meta.flowerTypes.map((fl) => {
            const selected = flower === fl;
            return (
              <button
                key={fl}
                type="button"
                onClick={() => updateParams({ flower: selected ? "" : fl })}
                className={`px-3 py-1.5 rounded-full border text-[11.5px] transition cursor-pointer ${
                  selected
                    ? "bg-[#555638] text-[#F5EFE3] border-[#555638] font-semibold"
                    : "bg-[#F5EFE3] text-[#393A27] border-[#E8DDCA] hover:border-[#555638]"
                }`}
              >
                {fl}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      {/* ==================== TIÊU ĐỀ & BREADCRUMB ==================== */}
      <div className="bg-[#EFE7D8] border border-[#E8DDCA] rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs text-[#77775A] flex items-center gap-1.5">
            <Link to="/" className="hover:text-[#393A27]">
              Trang chủ
            </Link>
            <span>/</span>
            <span className="text-[#393A27] font-medium">
              Bộ sưu tập hoa tươi
            </span>
          </div>
          <h1 className="font-doflorist text-3xl sm:text-4xl font-bold text-[#393A27] flex items-center gap-2.5">
            <span>Khám phá mẫu hoa ý nghĩa</span>
            <Flower2 className="w-6 h-6 text-[#555638]" />
          </h1>
          <p className="text-xs text-[#393A27]/80">
            Lọc nhanh theo dịp tặng, kiểu dáng, loài hoa, tone màu và thời gian
            giao hàng tại Đà Nẵng.
          </p>
        </div>

        {/* Ô tìm kiếm theo tên hoa / mã sản phẩm */}
        <div className="w-full md:w-80 relative">
          <input
            type="text"
            maxLength={100}
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
            placeholder="Tìm theo tên hoa, mã SKU (DF-...)..."
            className="w-full bg-[#FAF6EE] border border-[#E8DDCA] focus:border-[#555638] rounded-full py-2.5 pl-4 pr-10 text-xs text-[#393A27] outline-none"
          />
          {keywordInput ? (
            <button
              type="button"
              onClick={() => {
                setKeywordInput("");
                updateParams({ q: "" });
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#77775A] hover:text-[#393A27] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <Search className="w-4 h-4 text-[#555638] absolute right-3.5 top-1/2 -translate-y-1/2" />
          )}
        </div>
      </div>

      {/* ==================== BỐ CỤC CHÍNH: SIDEBAR LỌC + LƯỚI SẢN PHẨM ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Desktop */}
        <aside className="hidden lg:block lg:col-span-3 bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-5 sticky top-24">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#E8DDCA]">
            <span className="font-bold text-sm text-[#393A27] flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#555638]" />
              <span>Bộ lọc thông minh</span>
            </span>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={handleResetAll}
                className="text-[11px] font-semibold text-[#B85D3B] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Xóa ({activeFilterCount})</span>
              </button>
            )}
          </div>
          {renderFilterContent()}
        </aside>

        {/* Cột phải: Thanh sắp xếp + Thẻ lọc đang chọn + Lưới sản phẩm */}
        <div className="lg:col-span-9 space-y-5">
          {/* Thanh điều khiển trên */}
          <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#555638] text-[#F5EFE3] text-xs font-medium"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>
                  Bộ lọc {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}
                </span>
              </button>

              <span className="text-xs text-[#393A27]/85">
                Hiển thị{" "}
                <strong className="text-[#393A27]">{products.length}</strong> /{" "}
                <strong className="text-[#393A27]">{totalItems}</strong> mẫu hoa
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#77775A]">Sắp xếp:</span>
              <select
                value={sort}
                onChange={(e) => updateParams({ sort: e.target.value })}
                className="bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-1.5 text-xs font-medium text-[#393A27] outline-none focus:border-[#555638] cursor-pointer"
              >
                <option value="popular">Nổi bật & Bán chạy</option>
                <option value="newest">Mới nhất</option>
                <option value="price_asc">Giá: Thấp đến Cao</option>
                <option value="price_desc">Giá: Cao đến Thấp</option>
              </select>
            </div>
          </div>

          {/* Các thẻ bộ lọc đang áp dụng (Active Chips) */}
          {(activeFilterCount > 0 || keywordInput) && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {keywordInput && (
                <span className="inline-flex items-center gap-1.5 bg-[#EFE7D8] border border-[#E8DDCA] px-3 py-1 rounded-full">
                  Từ khóa: <strong>{keywordInput}</strong>
                  <button
                    type="button"
                    onClick={() => {
                      setKeywordInput("");
                      updateParams({ q: "" });
                    }}
                    className="cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {occasion && (
                <span className="inline-flex items-center gap-1.5 bg-[#EFE7D8] border border-[#E8DDCA] px-3 py-1 rounded-full">
                  Dịp: <strong>{occasion}</strong>
                  <button
                    type="button"
                    onClick={() => updateParams({ occasion: "" })}
                    className="cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {style && (
                <span className="inline-flex items-center gap-1.5 bg-[#EFE7D8] border border-[#E8DDCA] px-3 py-1 rounded-full">
                  Kiểu: <strong>{style}</strong>
                  <button
                    type="button"
                    onClick={() => updateParams({ style: "" })}
                    className="cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {flower && (
                <span className="inline-flex items-center gap-1.5 bg-[#EFE7D8] border border-[#E8DDCA] px-3 py-1 rounded-full">
                  Loài hoa: <strong>{flower}</strong>
                  <button
                    type="button"
                    onClick={() => updateParams({ flower: "" })}
                    className="cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {color && (
                <span className="inline-flex items-center gap-1.5 bg-[#EFE7D8] border border-[#E8DDCA] px-3 py-1 rounded-full">
                  Tone màu: <strong>{color}</strong>
                  <button
                    type="button"
                    onClick={() => updateParams({ color: "" })}
                    className="cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {(minPriceInput || maxPriceInput) && (
                <span className="inline-flex items-center gap-1.5 bg-[#EFE7D8] border border-[#E8DDCA] px-3 py-1 rounded-full">
                  Giá:{" "}
                  <strong>
                    {minPriceInput ? formatCurrency(minPriceInput) : "0đ"}
                  </strong>{" "}
                  –{" "}
                  <strong>
                    {maxPriceInput
                      ? formatCurrency(maxPriceInput)
                      : "Không giới hạn"}
                  </strong>
                  <button
                    type="button"
                    onClick={() => updateParams({ minPrice: "", maxPrice: "" })}
                    className="cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              <button
                type="button"
                onClick={handleResetAll}
                className="text-xs font-semibold text-[#B85D3B] hover:underline ml-1 cursor-pointer"
              >
                Xóa tất cả
              </button>
            </div>
          )}

          {/* Lưới sản phẩm */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-3 space-y-3 animate-pulse"
                >
                  <div className="aspect-square rounded-xl bg-[#E8DDCA]/70" />
                  <div className="h-4 bg-[#E8DDCA]/70 rounded w-3/4" />
                  <div className="h-4 bg-[#E8DDCA]/70 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-12 text-center space-y-3">
              <Flower2 className="w-10 h-10 text-[#77775A] mx-auto stroke-[1.3]" />
              <h3 className="font-doflorist text-2xl font-bold text-[#393A27]">
                Chưa tìm thấy mẫu hoa phù hợp
              </h3>
              <p className="text-xs text-[#77775A] max-w-md mx-auto">
                Bạn hãy thử nới rộng khoảng giá hoặc bỏ bớt tiêu chí lọc để khám
                phá thêm các thiết kế hoa tươi tại Do Florist.
              </p>
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-1.5 bg-[#555638] text-[#F5EFE3] text-xs font-medium px-5 py-2.5 rounded-full cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Xem tất cả mẫu hoa</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
              {products.map((product) => {
                const liked = wishlistIds.includes(product.id);
                return (
                  <div
                    key={product.id}
                    className="group bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-3 flex flex-col justify-between hover:shadow-md transition"
                  >
                    <div>
                      <div className="relative aspect-square rounded-xl overflow-hidden bg-[#F5EFE3] mb-3">
                        <Link
                          to={`/products/${product.id}`}
                          className="block w-full h-full"
                        >
                          <ProductImage
                            src={
                              product.imageUrl ||
                              product.thumbnailUrl ||
                              product.image
                            }
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                          />
                        </Link>

                        {product.badge && (
                          <span
                            className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold text-white pointer-events-none ${
                              product.badge === "Mới"
                                ? "bg-[#555638]"
                                : "bg-[#D97B66]"
                            }`}
                          >
                            {product.badge}
                            {product.discountPercent
                              ? ` -${product.discountPercent}%`
                              : ""}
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
                              liked ? "fill-[#D97B66] text-[#D97B66]" : ""
                            }`}
                          />
                        </button>

                        {/* Nhãn thời gian giao hàng góc dưới ảnh */}
                        <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAF6EE]/95 text-[#393A27] text-[10.5px] font-medium shadow-2xs pointer-events-none">
                          <Truck className="w-3 h-3 text-[#555638]" />
                          <span>
                            {product.deliveryEstimate || "Giao hỏa tốc 90p"}
                          </span>
                        </span>
                      </div>

                      <div className="px-1 space-y-1">
                        <div className="flex items-center justify-between text-[10.5px] text-[#77775A]">
                          <span>
                            {product.style} • {product.flowerType}
                          </span>
                          <span>{product.sku}</span>
                        </div>

                        <Link to={`/products/${product.id}`} className="block">
                          <h3 className="text-[14px] font-semibold text-[#393A27] group-hover:text-[#555638] line-clamp-1">
                            {product.name}
                          </h3>
                        </Link>
                      </div>
                    </div>

                    <div className="px-1 pt-2.5 flex items-end justify-between gap-2">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-[15px] font-bold text-[#B85D3B]">
                            {formatCurrency(product.price)}
                          </span>
                          {product.originalPrice && (
                            <span className="text-[11px] text-[#77775A] line-through">
                              {formatCurrency(product.originalPrice)}
                            </span>
                          )}
                        </div>
                        <div className="text-[10.5px] text-emerald-700 font-medium mt-0.5">
                          {product.inStock
                            ? "Còn hoa tươi trong ngày"
                            : "Tạm hết hoa"}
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

          {/* Phân trang AJAX */}
          {totalPages > 1 && (
            <div className="pt-4 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => updateParams({ page: page - 1 })}
                className="w-9 h-9 rounded-full bg-[#FAF6EE] border border-[#E8DDCA] disabled:opacity-40 flex items-center justify-center hover:bg-[#555638] hover:text-[#F5EFE3] transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => updateParams({ page: idx })}
                  className={`w-9 h-9 rounded-full text-xs font-semibold border transition cursor-pointer ${
                    idx === page
                      ? "bg-[#555638] text-[#F5EFE3] border-[#555638]"
                      : "bg-[#FAF6EE] text-[#393A27] border-[#E8DDCA] hover:border-[#555638]"
                  }`}
                >
                  {idx + 1}
                </button>
              ))}

              <button
                type="button"
                disabled={page >= totalPages - 1}
                onClick={() => updateParams({ page: page + 1 })}
                className="w-9 h-9 rounded-full bg-[#FAF6EE] border border-[#E8DDCA] disabled:opacity-40 flex items-center justify-center hover:bg-[#555638] hover:text-[#F5EFE3] transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ==================== DRAWER BỘ LỌC TRÊN MOBILE ==================== */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end lg:hidden">
          <div className="w-80 max-w-full bg-[#FAF6EE] h-full overflow-y-auto p-5 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8DDCA]">
              <span className="font-bold text-sm text-[#393A27]">
                Bộ lọc tìm kiếm
              </span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="p-1.5 rounded-full bg-[#E8DDCA]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderFilterContent()}
          </div>
        </div>
      )}
    </div>
  );
}
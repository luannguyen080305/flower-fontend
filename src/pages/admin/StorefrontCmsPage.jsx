import { useState, useEffect } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  Sparkles,
  ImagePlus,
  CheckCircle2,
  XCircle,
  Trash2,
  Save,
  BookOpen,
  Store,
  Loader2,
  ImageOff,
} from 'lucide-react';

const BACKEND_ORIGIN = (() => {
  const base = axiosClient?.defaults?.baseURL || '';
  if (/^https?:\/\//i.test(base)) {
    try {
      return new URL(base).origin;
    } catch {
      return '';
    }
  }
  return '';
})();

function resolveImageUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return '';
  if (/^[a-zA-Z]:[\\/]/.test(trimmed) || trimmed.startsWith('file://')) return '';
  if (/^(https?:\/\/|data:image\/|blob:)/i.test(trimmed)) return trimmed;

  const normalized = trimmed.replace(/\\/g, '/');
  if (normalized.startsWith('/uploads/') || normalized.startsWith('/api/')) {
    return `${BACKEND_ORIGIN}${normalized}`;
  }
  if (normalized.startsWith('uploads/') || normalized.startsWith('api/')) {
    return `${BACKEND_ORIGIN}/${normalized}`;
  }
  return normalized.startsWith('/') ? normalized : `/${normalized}`;
}

function CmsImage({ src, alt, className, onLoadFail }) {
  const resolvedSrc = resolveImageUrl(src);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [resolvedSrc]);

  if (!resolvedSrc || hasError) {
    return (
      <div
        title={resolvedSrc || src || 'Chưa có URL ảnh'}
        className={`${className} bg-[#efe7da] text-[#8a8668] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium px-1 text-center shrink-0`}
      >
        <ImageOff className="w-4 h-4 shrink-0" />
        <span>{src ? 'Lỗi ảnh' : 'No img'}</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading="lazy"
      onError={() => {
        setHasError(true);
        onLoadFail?.(true);
      }}
      onLoad={() => onLoadFail?.(false)}
      className={`${className} shrink-0`}
    />
  );
}

export default function StorefrontCmsPage() {
  const [tab, setTab] = useState('STORY'); // 'STORY' | 'BANNERS' | 'SETTINGS'
  const [banners, setBanners] = useState([]);
  const [stories, setStories] = useState([]);
  const [uploadingTarget, setUploadingTarget] = useState(null); // 'STORY' | 'BANNER' | null
  const [storyImgBroken, setStoryImgBroken] = useState(false);
  const [bannerImgBroken, setBannerImgBroken] = useState(false);

  const [settings, setSettings] = useState({
    shopName: 'Do Florist',
    brandSlogan: 'Mỗi bó hoa là một câu chuyện, mỗi món quà là một lời yêu thương.',
    footerTagline: 'Trao hoa bằng sự tận tâm, gửi yêu thương bằng cả trái tim.',
    address: '123 Nguyễn Văn Linh, Đà Nẵng',
    hotline: '0901 234 567',
    openingHours: '8:00 - 21:00 (Tất cả các ngày)',
    storeImageUrl: '/img/bouquet-login.jpg',
  });

  const [storyForm, setStoryForm] = useState({
    id: null,
    sectionType: 'MAIN_STORY',
    eyebrow: 'OUR STORY',
    title: '',
    summary: '',
    detailContent: '',
    brandQuote: 'Mỗi bó hoa là một câu chuyện, mỗi món quà là một lời yêu thương.',
    primaryImageUrl: '',
    secondaryImageUrl: '',
    ctaText: 'Khám phá thêm',
    ctaLink: '/products',
    displayOrder: 1,
    approvalStatus: 'APPROVED',
  });

  const [bannerForm, setBannerForm] = useState({
    id: null,
    title: '',
    subtitle: '',
    ctaText: 'Khám phá bộ sưu tập',
    ctaLink: '/products',
    imageUrl: '',
    displayOrder: 1,
    approvalStatus: 'APPROVED',
  });

  useEffect(() => {
    setStoryImgBroken(false);
  }, [storyForm.primaryImageUrl]);

  useEffect(() => {
    setBannerImgBroken(false);
  }, [bannerForm.imageUrl]);

  const loadCmsData = async () => {
    try {
      const [homeRes, bannerRes, storyRes] = await Promise.all([
        axiosClient.get('/storefront/home'),
        axiosClient.get('/admin/storefront/banners'),
        axiosClient.get('/admin/storefront/stories'),
      ]);
      if (homeRes.data?.storeInfo) setSettings(homeRes.data.storeInfo);
      setBanners(bannerRes.data || []);
      setStories(storyRes.data || []);
    } catch (err) {
      console.error('Lỗi tải CMS:', err);
    }
  };

  useEffect(() => {
    loadCmsData();
  }, []);

  const handleUploadImage = async (event, target, onSuccess) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', 'storefront');

    setUploadingTarget(target);
    try {
      const res = await axiosClient.post('/admin/storefront/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploadedUrl = res.data?.url || res.data?.imageUrl || res.data?.data?.url;
      if (uploadedUrl) {
        onSuccess(String(uploadedUrl).trim());
      } else {
        alert('Upload thành công nhưng server không trả về đường dẫn ảnh.');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Ảnh không hợp lệ (Chỉ nhận JPG/PNG/WEBP <= 5MB).');
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleSaveStory = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post('/admin/storefront/stories', storyForm);
      setStoryForm({
        id: null,
        sectionType: 'MAIN_STORY',
        eyebrow: 'OUR STORY',
        title: '',
        summary: '',
        detailContent: '',
        brandQuote: 'Mỗi bó hoa là một câu chuyện, mỗi món quà là một lời yêu thương.',
        primaryImageUrl: '',
        secondaryImageUrl: '',
        ctaText: 'Khám phá thêm',
        ctaLink: '/products',
        displayOrder: stories.length + 1,
        approvalStatus: 'PENDING_REVIEW',
      });
      await loadCmsData();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể lưu câu chuyện.');
    }
  };

  const handleApproveStory = async (id, status) => {
    try {
      await axiosClient.patch(`/admin/storefront/stories/${id}/approval`, null, {
        params: { status },
      });
      await loadCmsData();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể cập nhật trạng thái duyệt.');
    }
  };

  const handleSaveBanner = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post('/admin/storefront/banners', bannerForm);
      setBannerForm({
        id: null,
        title: '',
        subtitle: '',
        ctaText: 'Khám phá bộ sưu tập',
        ctaLink: '/products',
        imageUrl: '',
        displayOrder: banners.length + 1,
        approvalStatus: 'PENDING_REVIEW',
      });
      await loadCmsData();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể lưu banner.');
    }
  };

  const handleApproveBanner = async (id, status) => {
    try {
      await axiosClient.patch(`/admin/storefront/banners/${id}/approval`, null, {
        params: { status },
      });
      await loadCmsData();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể cập nhật trạng thái duyệt banner.');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.put('/admin/storefront/settings', settings);
      alert('Đã cập nhật thông tin cửa hàng & thông điệp thương hiệu!');
      await loadCmsData();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể lưu cấu hình cửa hàng.');
    }
  };

  const resolvedStoryPreview = resolveImageUrl(storyForm.primaryImageUrl);
  const resolvedBannerPreview = resolveImageUrl(bannerForm.imageUrl);

  return (
    <div className="space-y-5">
      <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-editorial text-2xl font-bold text-[#47452a]">
            Quản trị Trang chủ & Câu chuyện thương hiệu
          </h1>
          <p className="text-xs text-[#6e6b4b] mt-1">
            Cập nhật Banner, Our Story, thông tin cửa hàng và kiểm duyệt nội dung trước khi hiển thị công khai
          </p>
        </div>

        <div className="inline-flex bg-[#efe7da] p-1 rounded-xl border border-[#dcd2c0] text-xs font-semibold gap-1">
          <button
            onClick={() => setTab('STORY')}
            className={`px-3.5 py-1.5 rounded-lg cursor-pointer flex items-center gap-1.5 ${
              tab === 'STORY' ? 'bg-[#585535] text-white' : 'text-[#555236]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" /> Câu chuyện (Our Story)
          </button>
          <button
            onClick={() => setTab('BANNERS')}
            className={`px-3.5 py-1.5 rounded-lg cursor-pointer flex items-center gap-1.5 ${
              tab === 'BANNERS' ? 'bg-[#585535] text-white' : 'text-[#555236]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" /> Banner Hero
          </button>
          <button
            onClick={() => setTab('SETTINGS')}
            className={`px-3.5 py-1.5 rounded-lg cursor-pointer flex items-center gap-1.5 ${
              tab === 'SETTINGS' ? 'bg-[#585535] text-white' : 'text-[#555236]'
            }`}
          >
            <Store className="w-3.5 h-3.5" /> Thông tin cửa hàng
          </button>
        </div>
      </div>

      {/* TAB 1: OUR STORY */}
      {tab === 'STORY' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
          <form
            onSubmit={handleSaveStory}
            className="lg:col-span-5 bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 space-y-3"
          >
            <h2 className="font-serif-editorial text-lg font-bold text-[#3b3922]">
              {storyForm.id ? 'Chỉnh sửa mục Câu chuyện' : 'Thêm mục Câu chuyện mới'}
            </h2>
            <input
              required
              placeholder="Tiêu đề (VD: Câu chuyện của Do Florist)"
              value={storyForm.title}
              onChange={(e) => setStoryForm({ ...storyForm, title: e.target.value })}
              className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-semibold"
            />
            <textarea
              required
              rows={3}
              placeholder="Nội dung tóm tắt hiển thị trên trang chủ..."
              value={storyForm.summary}
              onChange={(e) => setStoryForm({ ...storyForm, summary: e.target.value })}
              className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
            />
            <textarea
              rows={3}
              placeholder="Nội dung chi tiết (Hành trình, triết lý, cam kết chất lượng)..."
              value={storyForm.detailContent || ''}
              onChange={(e) => setStoryForm({ ...storyForm, detailContent: e.target.value })}
              className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
            />
            <input
              placeholder="Thông điệp thương hiệu (Quote)"
              value={storyForm.brandQuote || ''}
              onChange={(e) => setStoryForm({ ...storyForm, brandQuote: e.target.value })}
              className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl italic"
            />
            <div className="flex items-center gap-2">
              <input
                placeholder="URL ảnh chính"
                value={storyForm.primaryImageUrl || ''}
                onChange={(e) => setStoryForm({ ...storyForm, primaryImageUrl: e.target.value })}
                className="flex-1 px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
              />
              <label
                className={`px-3 py-2 rounded-xl bg-[#efe7da] font-semibold inline-flex items-center gap-1 shrink-0 ${
                  uploadingTarget === 'STORY' ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                }`}
              >
                {uploadingTarget === 'STORY' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ImagePlus className="w-4 h-4" />
                )}
                {uploadingTarget === 'STORY' ? 'Đang tải...' : 'Tải ảnh'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) =>
                    handleUploadImage(e, 'STORY', (url) =>
                      setStoryForm((prev) => ({ ...prev, primaryImageUrl: url }))
                    )
                  }
                />
              </label>
            </div>
            {storyForm.primaryImageUrl && (
              <div className="space-y-1">
                <CmsImage
                  src={storyForm.primaryImageUrl}
                  alt={storyForm.title || 'Xem trước ảnh câu chuyện'}
                  onLoadFail={setStoryImgBroken}
                  className="w-full h-36 rounded-xl object-cover border border-[#dcd2c0]"
                />
                {(storyImgBroken || !resolvedStoryPreview) && (
                  <div className="text-[11px] text-rose-700 break-all">
                    Không tải được ảnh từ: {resolvedStoryPreview || storyForm.primaryImageUrl}
                  </div>
                )}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="Nhãn nút CTA"
                value={storyForm.ctaText || ''}
                onChange={(e) => setStoryForm({ ...storyForm, ctaText: e.target.value })}
                className="px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
              />
              <input
                placeholder="Link điều hướng (/products)"
                value={storyForm.ctaLink || ''}
                onChange={(e) => setStoryForm({ ...storyForm, ctaLink: e.target.value })}
                className="px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
              />
            </div>
            <button
              type="submit"
              disabled={uploadingTarget === 'STORY'}
              className="w-full py-2.5 rounded-xl bg-[#585535] disabled:opacity-60 text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" /> Lưu nội dung câu chuyện
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {stories.map((st) => (
              <div key={st.id} className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {st.primaryImageUrl && (
                      <CmsImage
                        src={st.primaryImageUrl}
                        alt={st.title}
                        className="w-16 h-16 rounded-xl object-cover border border-[#dcd2c0]"
                      />
                    )}
                    <div className="min-w-0">
                      <span className="font-bold text-sm text-[#3b3922] block">{st.title}</span>
                      <p className="text-[#555236] mt-0.5">{st.summary}</p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                      st.approvalStatus === 'APPROVED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {st.approvalStatus === 'APPROVED' ? 'Đã duyệt công khai' : 'Chờ kiểm duyệt'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setStoryForm(st)}
                    className="px-3 py-1 rounded-lg bg-[#efe7da] font-semibold cursor-pointer"
                  >
                    Sửa
                  </button>
                  {st.approvalStatus !== 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => handleApproveStory(st.id, 'APPROVED')}
                      className="px-3 py-1 rounded-lg bg-emerald-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Duyệt công khai
                    </button>
                  )}
                  {st.approvalStatus === 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => handleApproveStory(st.id, 'PENDING_REVIEW')}
                      className="px-3 py-1 rounded-lg bg-amber-100 text-amber-900 font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Ẩn / Thu hồi duyệt
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      if (window.confirm('Xóa mục câu chuyện này?')) {
                        try {
                          await axiosClient.delete(`/admin/storefront/stories/${st.id}`);
                          loadCmsData();
                        } catch (err) {
                          alert(err.response?.data?.message || 'Không thể xóa mục câu chuyện.');
                        }
                      }
                    }}
                    className="px-3 py-1 rounded-lg bg-rose-100 text-rose-800 font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: BANNERS */}
      {tab === 'BANNERS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
          <form
            onSubmit={handleSaveBanner}
            className="lg:col-span-5 bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 space-y-3"
          >
            <h2 className="font-serif-editorial text-lg font-bold text-[#3b3922]">Thêm / Sửa Banner Hero</h2>
            <input
              required
              placeholder="Tiêu đề lớn trên Banner"
              value={bannerForm.title}
              onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
              className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-semibold"
            />
            <textarea
              rows={2}
              placeholder="Mô tả ngắn dưới tiêu đề"
              value={bannerForm.subtitle || ''}
              onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
              className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
            />
            <div className="flex items-center gap-2">
              <input
                required
                placeholder="URL ảnh Banner"
                value={bannerForm.imageUrl}
                onChange={(e) => setBannerForm({ ...bannerForm, imageUrl: e.target.value })}
                className="flex-1 px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
              />
              <label
                className={`px-3 py-2 rounded-xl bg-[#efe7da] font-semibold inline-flex items-center gap-1 shrink-0 ${
                  uploadingTarget === 'BANNER' ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                }`}
              >
                {uploadingTarget === 'BANNER' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ImagePlus className="w-4 h-4" />
                )}
                {uploadingTarget === 'BANNER' ? 'Đang tải...' : 'Upload'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) =>
                    handleUploadImage(e, 'BANNER', (url) =>
                      setBannerForm((prev) => ({ ...prev, imageUrl: url }))
                    )
                  }
                />
              </label>
            </div>
            {bannerForm.imageUrl && (
              <div className="space-y-1">
                <CmsImage
                  src={bannerForm.imageUrl}
                  alt={bannerForm.title || 'Xem trước Banner'}
                  onLoadFail={setBannerImgBroken}
                  className="w-full h-36 rounded-xl object-cover border border-[#dcd2c0]"
                />
                {(bannerImgBroken || !resolvedBannerPreview) && (
                  <div className="text-[11px] text-rose-700 break-all">
                    Không tải được ảnh từ: {resolvedBannerPreview || bannerForm.imageUrl}
                  </div>
                )}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="Chữ trên nút CTA"
                value={bannerForm.ctaText}
                onChange={(e) => setBannerForm({ ...bannerForm, ctaText: e.target.value })}
                className="px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
              />
              <input
                placeholder="Đường dẫn (/products)"
                value={bannerForm.ctaLink}
                onChange={(e) => setBannerForm({ ...bannerForm, ctaLink: e.target.value })}
                className="px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
              />
            </div>
            <button
              type="submit"
              disabled={uploadingTarget === 'BANNER'}
              className="w-full py-2.5 rounded-xl bg-[#585535] disabled:opacity-60 text-white font-bold cursor-pointer"
            >
              Lưu Banner
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {banners.map((b) => (
              <div
                key={b.id}
                className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CmsImage
                    src={b.imageUrl}
                    alt={b.title}
                    className="w-20 h-14 rounded-xl object-cover border border-[#dcd2c0]"
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-[#3b3922] truncate">{b.title}</div>
                    <div className="text-[11px] text-[#6e6b4b] line-clamp-2">{b.subtitle}</div>
                    <span
                      className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        b.approvalStatus === 'APPROVED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {b.approvalStatus === 'APPROVED' ? 'Đã duyệt công khai' : 'Chờ duyệt'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setBannerForm(b)}
                    className="px-2.5 py-1 rounded-lg bg-[#efe7da] font-semibold cursor-pointer"
                  >
                    Sửa
                  </button>
                  {b.approvalStatus !== 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => handleApproveBanner(b.id, 'APPROVED')}
                      className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-semibold cursor-pointer"
                    >
                      Duyệt
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await axiosClient.delete(`/admin/storefront/banners/${b.id}`);
                        loadCmsData();
                      } catch (err) {
                        alert(err.response?.data?.message || 'Không thể xóa banner.');
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 font-semibold cursor-pointer"
                  >
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: STORE SETTINGS */}
      {tab === 'SETTINGS' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-6 max-w-2xl space-y-4 text-xs"
        >
          <h2 className="font-serif-editorial text-lg font-bold text-[#3b3922]">
            Thông tin cửa hàng & Thông điệp thương hiệu
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">Tên thương hiệu</label>
              <input
                value={settings.shopName || ''}
                onChange={(e) => setSettings({ ...settings, shopName: e.target.value })}
                className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Số điện thoại / Hotline</label>
              <input
                value={settings.hotline || ''}
                onChange={(e) => setSettings({ ...settings, hotline: e.target.value })}
                className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold mb-1">Địa chỉ cửa hàng</label>
            <input
              value={settings.address || ''}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Giờ mở cửa</label>
            <input
              value={settings.openingHours || ''}
              onChange={(e) => setSettings({ ...settings, openingHours: e.target.value })}
              className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Thông điệp thương hiệu (Slogan)</label>
            <input
              value={settings.brandSlogan || ''}
              onChange={(e) => setSettings({ ...settings, brandSlogan: e.target.value })}
              className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-[#585535] text-white font-bold cursor-pointer"
          >
            Lưu cấu hình cửa hàng
          </button>
        </form>
      )}
    </div>
  );
}
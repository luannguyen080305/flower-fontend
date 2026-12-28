import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const CartContext = createContext();

const FALLBACK_FLOWER_SVG =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200' viewBox='0 0 200 200'><rect width='200' height='200' fill='%23EFE7D8'/><circle cx='100' cy='88' r='26' fill='%23D5C7AE'/><circle cx='100' cy='88' r='10' fill='%23555638'/><path d='M100 114 L100 155 M100 135 Q82 125 78 115 M100 140 Q118 130 122 120' stroke='%23555638' stroke-width='4' fill='none' stroke-linecap='round'/></svg>";

function pickPositivePrice(...candidates) {
  for (const val of candidates) {
    const num = Number(val);
    if (!Number.isNaN(num) && num > 0) {
      return num;
    }
  }
  return 0;
}

function normalizeCartImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return FALLBACK_FLOWER_SVG;
  }
  const url = rawUrl.trim();
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  if (url.startsWith('/uploads') || url.startsWith('/api/')) {
    const base = import.meta?.env?.VITE_API_URL || 'http://localhost:8081/api';
    const origin = base.replace(/\/api\/?$/, '');
    return `${origin}${url}`;
  }
  return url;
}

function decodeJwtPayload(token) {
  try {
    if (!token || typeof token !== 'string') return null;
    const raw = token.startsWith('Bearer ') ? token.slice(7).trim() : token.trim();
    if (!raw.startsWith('eyJ')) return null;
    const parts = raw.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

// Xác định key giỏ hàng riêng cho từng tài khoản hoặc khách chưa đăng nhập
export function getActiveCartStorageKey() {
  try {
    const priorityUserKeys = ['user', 'currentUser', 'authUser', 'userInfo', 'account', 'doflorist_user'];
    for (const k of priorityUserKeys) {
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const u = parsed?.user || parsed;
      const identifier = u?.id ?? u?.userId ?? u?.email ?? u?.username;
      if (identifier !== undefined && identifier !== null && String(identifier).trim() !== '') {
        return `flower_cart_user_${String(identifier).trim().toLowerCase()}`;
      }
    }

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || key.toLowerCase().includes('cart')) continue;
      const val = localStorage.getItem(key);
      if (!val) continue;

      const payload = decodeJwtPayload(val);
      if (payload) {
        if (payload.exp && payload.exp * 1000 < Date.now()) {
          continue;
        }
        const sub = payload.userId ?? payload.id ?? payload.sub ?? payload.email;
        if (sub !== undefined && sub !== null && String(sub).trim() !== '') {
          return `flower_cart_user_${String(sub).trim().toLowerCase()}`;
        }
      }
    }
  } catch {
    // Bỏ qua lỗi parse JSON
  }

  return 'flower_cart_guest';
}

function readCartFromStorage(storageKey) {
  try {
    const saved = localStorage.getItem(storageKey);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getItemUniqueKey(item, idx = 0) {
  if (item?.cartItemKey) return String(item.cartItemKey);
  const pId = item?.productId ?? item?.product?.id ?? item?.id ?? 0;
  const vPart = item?.variantId ?? item?.variantName ?? item?.sizeName ?? 0;
  return `${pId}-${vPart}-${idx}`;
}

export function CartProvider({ children }) {
  const [cartState, setCartState] = useState(() => {
    const key = getActiveCartStorageKey();
    return {
      storageKey: key,
      items: readCartFromStorage(key),
    };
  });

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const updateCartForCurrentUser = useCallback((updater) => {
    const currentKey = getActiveCartStorageKey();
    setCartState((prev) => {
      const baseItems = prev.storageKey === currentKey ? prev.items : readCartFromStorage(currentKey);
      const nextItems = typeof updater === 'function' ? updater(baseItems) : updater;
      const safeItems = Array.isArray(nextItems) ? nextItems : [];
      try {
        localStorage.setItem(currentKey, JSON.stringify(safeItems));
      } catch {
        // Ignore quota error
      }
      return {
        storageKey: currentKey,
        items: safeItems,
      };
    });
  }, []);

  // Tự động chuyển giỏ hàng ngay khi đăng nhập, đăng xuất hoặc đổi tài khoản
  useEffect(() => {
    const syncAccountCart = () => {
      const latestKey = getActiveCartStorageKey();
      setCartState((prev) => {
        if (prev.storageKey === latestKey) return prev;
        return {
          storageKey: latestKey,
          items: readCartFromStorage(latestKey),
        };
      });
    };

    window.addEventListener('storage', syncAccountCart);
    window.addEventListener('focus', syncAccountCart);
    window.addEventListener('auth-changed', syncAccountCart);
    const interval = setInterval(syncAccountCart, 400);

    return () => {
      window.removeEventListener('storage', syncAccountCart);
      window.removeEventListener('focus', syncAccountCart);
      window.removeEventListener('auth-changed', syncAccountCart);
      clearInterval(interval);
    };
  }, []);

  const addToCart = useCallback(
    (productOrItem, variantArg = 'Tiêu chuẩn', quantity = 1) => {
      const isCustomItemObj = Boolean(productOrItem && productOrItem.productId);

      if (isCustomItemObj) {
        const qtyToAdd = Math.max(1, Number(productOrItem.quantity || quantity || 1));
        const resolvedImg = normalizeCartImageUrl(
          productOrItem.imageUrl || productOrItem.thumbnailUrl || productOrItem.image
        );
        const resolvedUnitPrice = pickPositivePrice(
          productOrItem.unitPrice,
          productOrItem.unitTotalPrice,
          productOrItem.flowerUnitPrice,
          productOrItem.salePrice,
          productOrItem.price,
          productOrItem.finalPrice,
          productOrItem.basePrice
        );
        const resolvedFlowerPrice = pickPositivePrice(
          productOrItem.flowerUnitPrice,
          resolvedUnitPrice
        );

        const normalized = {
          ...productOrItem,
          name: productOrItem.name || productOrItem.productName || 'Mẫu hoa Do Florist',
          productName: productOrItem.productName || productOrItem.name || 'Mẫu hoa Do Florist',
          thumbnailUrl: resolvedImg,
          imageUrl: resolvedImg,
          variantName: productOrItem.sizeName || productOrItem.variantName || 'Tiêu chuẩn',
          sizeName: productOrItem.sizeName || productOrItem.variantName || 'Tiêu chuẩn',
          unitPrice: resolvedUnitPrice,
          flowerUnitPrice: resolvedFlowerPrice,
          price: resolvedUnitPrice,
          quantity: qtyToAdd,
        };

        updateCartForCurrentUser((prev) => {
          const itemKey =
            normalized.cartItemKey ||
            `${normalized.productId}-${normalized.variantId || 0}-${Date.now()}`;
          normalized.cartItemKey = itemKey;

          const existingIdx = prev.findIndex((it) => it.cartItemKey === itemKey);
          if (existingIdx > -1) {
            const updated = [...prev];
            updated[existingIdx] = {
              ...updated[existingIdx],
              ...normalized,
              quantity: Number(updated[existingIdx].quantity || 1) + qtyToAdd,
            };
            return updated;
          }
          return [...prev, normalized];
        });
        setIsDrawerOpen(true);
        return;
      }

      const product = productOrItem;
      const isVariantObj = typeof variantArg === 'object' && variantArg !== null;
      const variantName = isVariantObj
        ? variantArg.variantName || variantArg.sizeName || 'Tiêu chuẩn'
        : variantArg || 'Tiêu chuẩn';
      const variantId = isVariantObj ? variantArg.id ?? null : null;

      const basePrice = pickPositivePrice(
        product.salePrice,
        product.finalPrice,
        product.price,
        product.basePrice,
        product.originalPrice
      );
      const multiplier = variantName === 'VIP' ? 1.5 : variantName === 'Lớn' ? 1.2 : 1;
      const unitPrice = isVariantObj
        ? pickPositivePrice(
            variantArg.finalPrice,
            variantArg.salePrice,
            variantArg.price,
            basePrice
          )
        : Math.round(basePrice * multiplier);

      const qtyToAdd = Math.max(1, Number(quantity || 1));
      const resolvedProductImg = normalizeCartImageUrl(
        (isVariantObj && variantArg.imageUrl) ||
          product.thumbnailUrl ||
          product.imageUrl ||
          product.mainImageUrl
      );

      updateCartForCurrentUser((prev) => {
        const existingIndex = prev.findIndex(
          (item) =>
            item.productId === product.id &&
            (item.variantId ?? null) === variantId &&
            (item.variantName || item.sizeName) === variantName &&
            !item.greetingMessage &&
            !item.bannerText &&
            (!item.selectedAddons || item.selectedAddons.length === 0)
        );

        if (existingIndex > -1) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            thumbnailUrl: resolvedProductImg,
            imageUrl: resolvedProductImg,
            unitPrice,
            flowerUnitPrice: unitPrice,
            price: unitPrice,
            quantity: Number(updated[existingIndex].quantity || 1) + qtyToAdd,
          };
          return updated;
        }

        return [
          ...prev,
          {
            cartItemKey: `${product.id}-${variantId || variantName}-${Date.now()}`,
            productId: product.id,
            name: product.name,
            productName: product.name,
            thumbnailUrl: resolvedProductImg,
            imageUrl: resolvedProductImg,
            variantId,
            variantName,
            sizeName: variantName,
            unitPrice,
            flowerUnitPrice: unitPrice,
            price: unitPrice,
            quantity: qtyToAdd,
          },
        ];
      });
      setIsDrawerOpen(true);
    },
    [updateCartForCurrentUser]
  );

  const updateQuantity = useCallback(
    (indexOrKey, deltaOrNewQty) => {
      updateCartForCurrentUser((prev) => {
        if (typeof indexOrKey === 'number') {
          return prev
            .map((item, i) =>
              i === indexOrKey
                ? { ...item, quantity: Number(item.quantity || 1) + Number(deltaOrNewQty) }
                : item
            )
            .filter((item) => item.quantity > 0);
        }

        const targetKey = String(indexOrKey);
        const nextQty = Math.max(1, Number(deltaOrNewQty || 1));
        return prev.map((item, idx) =>
          getItemUniqueKey(item, idx) === targetKey ? { ...item, quantity: nextQty } : item
        );
      });
    },
    [updateCartForCurrentUser]
  );

  const removeFromCart = useCallback(
    (keyOrIndex) => {
      updateCartForCurrentUser((prev) => {
        if (typeof keyOrIndex === 'number') {
          return prev.filter((_, i) => i !== keyOrIndex);
        }
        const targetKey = String(keyOrIndex);
        return prev.filter((item, idx) => getItemUniqueKey(item, idx) !== targetKey);
      });
    },
    [updateCartForCurrentUser]
  );

  const clearCart = useCallback(() => {
    updateCartForCurrentUser([]);
  }, [updateCartForCurrentUser]);

  const cart = cartState.items;
  const totalItems = cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const totalAmount = cart.reduce(
    (sum, item) =>
      sum +
      pickPositivePrice(item.unitPrice, item.flowerUnitPrice, item.unitTotalPrice, item.price) *
        (Number(item.quantity) || 0),
    0
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        cartItems: cart,
        setCart: updateCartForCurrentUser,
        setCartItems: updateCartForCurrentUser,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        totalItems,
        totalAmount,
        isDrawerOpen,
        setIsDrawerOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
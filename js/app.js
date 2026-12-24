// منتجات افتراضية عند أول تشغيل
const DEFAULT_PRODUCTS = [
  { id: 1, name: "قهوة مختصة", price: 1200, cat: "مشروبات", emoji: "☕" },
  { id: 2, name: "سبانيش لاتيه", price: 1500, cat: "مشروبات", emoji: "🧋" },
  { id: 3, name: "سماش برجر", price: 2500, cat: "وجبات", emoji: "🍔" },
  { id: 4, name: "تشيز كيك", price: 1800, cat: "وجبات", emoji: "🍰" },
  { id: 5, name: "ساعة يد كلاسيك", price: 8500, cat: "إكسسوارات", emoji: "⌚" },
  { id: 6, name: "عطر عود 50مل", price: 6000, cat: "إكسسوارات", emoji: "🧴" }
];

let products = JSON.parse(localStorage.getItem("pos_products")) || DEFAULT_PRODUCTS;
let sales = JSON.parse(localStorage.getItem("pos_sales")) || [];
let cart = [];
let activeCategory = "الكل";
let lastInvoice = null;

// عناصر DOM
const searchInput = document.getElementById("searchInput");
const categoryTabs = document.getElementById("categoryTabs");
const productsGrid = document.getElementById("productsGrid");
const cartItemsEl = document.getElementById("cartItems");
const subtotalText = document.getElementById("subtotalText");
const discountText = document.getElementById("discountText");
const grandTotalText = document.getElementById("grandTotalText");
const discountInput = document.getElementById("discountInput");

// حفظ البيانات محلياً
const saveData = () => {
  localStorage.setItem("pos_products", JSON.stringify(products));
  localStorage.setItem("pos_sales", JSON.stringify(sales));
};

// 1. رسم التصنيفات
function renderCategories() {
  const cats = ["الكل", ...new Set(products.map((p) => p.cat))];
  categoryTabs.innerHTML = cats
    .map(
      (c) =>
        `<button class="cat-tab ${c === activeCategory ? "active" : ""}" data-cat="${c}">${c}</button>`
    )
    .join("");

  categoryTabs.querySelectorAll(".cat-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.cat;
      renderCategories();
      renderProducts();
    });
  });
}

// 2. رسم المنتجات
function renderProducts() {
  const q = searchInput.value.trim().toLowerCase();
  const list = products.filter((p) => {
    const matchCat = activeCategory === "الكل" || p.cat === activeCategory;
    const matchSearch = p.name.toLowerCase().includes(q) || String(p.id).includes(q);
    return matchCat && matchSearch;
  });

  productsGrid.innerHTML = list
    .map(
      (p) => `
      <div class="product-card" onclick="addToCart(${p.id})">
        <span class="product-emoji">${p.emoji}</span>
        <h3>${p.name}</h3>
        <div class="product-price">${p.price.toLocaleString()} ريال</div>
      </div>
    `
    )
    .join("");
}

// 3. إدارة السلة
window.addToCart = function (id) {
  const prod = products.find((p) => p.id === id);
  if (!prod) return;
  const existing = cart.find((c) => c.id === id);
  if (existing) existing.qty += 1;
  else cart.push({ ...prod, qty: 1 });
  renderCart();
};

window.changeQty = function (id, delta) {
  const item = cart.find((c) => c.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter((c) => c.id !== id);
  renderCart();
};

function getTotals() {
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const discount = Math.max(0, Number(discountInput.value) || 0);
  const total = Math.max(0, subtotal - discount);
  return { subtotal, discount, total };
}

function renderCart() {
  if (cart.length === 0) {
    cartItemsEl.innerHTML = `<p class="empty-msg">اختر منتجات من القائمة لبدء البيع</p>`;
  } else {
    cartItemsEl.innerHTML = cart
      .map(
        (i) => `
        <div class="cart-item">
          <div>
            <strong>${i.emoji} ${i.name}</strong>
            <div style="color:#10b981; font-size:0.82rem;">${(i.price * i.qty).toLocaleString()} ريال</div>
          </div>
          <div class="qty-box">
            <button class="qty-btn" onclick="changeQty(${i.id}, -1)">-</button>
            <span>${i.qty}</span>
            <button class="qty-btn" onclick="changeQty(${i.id}, 1)">+</button>
          </div>
        </div>
      `
      )
      .join("");
  }

  const { subtotal, discount, total } = getTotals();
  subtotalText.textContent = `${subtotal.toLocaleString()} ريال`;
  discountText.textContent = `${discount.toLocaleString()} ريال`;
  grandTotalText.textContent = `${total.toLocaleString()} ريال`;
}

// 4. إتمام البيع وإصدار الفاتورة
document.getElementById("checkoutBtn").addEventListener("click", () => {
  if (cart.length === 0) {
    alert("السلة فارغة! أضف منتجاً واحداً على الأقل.");
    return;
  }

  const { subtotal, discount, total } = getTotals();
  const invoice = {
    id: "INV-" + Date.now().toString().slice(-5),
    date: new Date().toLocaleString("ar-YE"),
    customer: document.getElementById("customerName").value.trim() || "عميل نقدي",
    phone: document.getElementById("customerPhone").value.trim(),
    payment: document.getElementById("paymentMethod").value,
    items: [...cart],
    subtotal,
    discount,
    total
  };

  sales.unshift(invoice);
  lastInvoice = invoice;
  saveData();

  showReceipt(invoice);

  // تفريغ السلة بعد البيع
  cart = [];
  discountInput.value = "";
  document.getElementById("customerName").value = "";
  document.getElementById("customerPhone").value = "";
  renderCart();
});

function showReceipt(inv) {
  document.getElementById("receiptMeta").textContent = `رقم الفاتورة: ${inv.id} | ${inv.date}`;
  document.getElementById("receiptCustomer").innerHTML = `
    <div>العميل: <strong>${inv.customer}</strong></div>
    <div>الدفع: <strong>${inv.payment}</strong></div>
  `;
  document.getElementById("receiptBody").innerHTML = inv.items
    .map(
      (i) => `
      <tr>
        <td>${i.name}</td>
        <td>×${i.qty}</td>
        <td>${(i.price * i.qty).toLocaleString()}</td>
      </tr>
    `
    )
    .join("");

  document.getElementById("receiptTotals").innerHTML = `
    <div>المجموع: ${inv.subtotal.toLocaleString()} ريال</div>
    <div>الخصم: ${inv.discount.toLocaleString()} ريال</div>
    <div style="font-size:1.05rem;">الإجمالي: ${inv.total.toLocaleString()} ريال</div>
  `;

  document.getElementById("receiptModal").classList.remove("hidden");
}

// طباعة وإرسال واتساب
document.getElementById("printReceiptBtn").addEventListener("click", () => window.print());

document.getElementById("whatsappReceiptBtn").addEventListener("click", () => {
  if (!lastInvoice) return;
  const itemsLines = lastInvoice.items
    .map((i) => `• ${i.name} (×${i.qty}) = ${(i.price * i.qty).toLocaleString()} ريال`)
    .join("\n");

  const msg =
    `🧾 *فاتورة رقم ${lastInvoice.id}*\n` +
    `📅 ${lastInvoice.date}\n` +
    `👤 العميل: ${lastInvoice.customer}\n` +
    `💳 الدفع: ${lastInvoice.payment}\n\n` +
    `${itemsLines}\n\n` +
    `💰 *الإجمالي: ${lastInvoice.total.toLocaleString()} ريال*\n` +
    `شكراً لتعاملكم معنا 💛`;

  const phone = lastInvoice.phone.replace(/\D/g, "");
  const url = phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  window.open(url, "_blank");
});

// 5. إضافة منتج جديد
const addProductModal = document.getElementById("addProductModal");
document.getElementById("openAddProductBtn").addEventListener("click", () => addProductModal.classList.remove("hidden"));
document.getElementById("closeAddProductBtn").addEventListener("click", () => addProductModal.classList.add("hidden"));

document.getElementById("addProductForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const newProd = {
    id: Date.now(),
    name: document.getElementById("newProdName").value.trim(),
    price: Number(document.getElementById("newProdPrice").value),
    cat: document.getElementById("newProdCat").value,
    emoji: document.getElementById("newProdEmoji").value.trim() || "📦"
  };
  products.push(newProd);
  saveData();
  renderCategories();
  renderProducts();
  e.target.reset();
  addProductModal.classList.add("hidden");
});

// 6. تقرير المبيعات اليومي
const reportModal = document.getElementById("reportModal");
document.getElementById("openReportBtn").addEventListener("click", () => {
  const totalSales = sales.reduce((s, inv) => s + inv.total, 0);
  const count = sales.length;
  const avg = count ? Math.round(totalSales / count) : 0;

  document.getElementById("repTotalSales").textContent = `${totalSales.toLocaleString()} ريال`;
  document.getElementById("repInvoiceCount").textContent = count;
  document.getElementById("repAvgSale").textContent = `${avg.toLocaleString()} ريال`;

  document.getElementById("salesHistoryList").innerHTML = count
    ? sales
        .map(
          (inv) => `
          <div class="sale-row">
            <div>
              <strong>${inv.id}</strong> — ${inv.customer}
              <div style="color:#94a3b8; font-size:0.78rem;">${inv.date} (${inv.payment})</div>
            </div>
            <strong style="color:#10b981;">${inv.total.toLocaleString()} ريال</strong>
          </div>
        `
        )
        .join("")
    : `<p class="empty-msg">لا توجد مبيعات مسجلة اليوم بعد.</p>`;

  reportModal.classList.remove("hidden");
});

document.getElementById("closeReportBtn").addEventListener("click", () => reportModal.classList.add("hidden"));
document.getElementById("closeReceiptBtn").addEventListener("click", () => document.getElementById("receiptModal").classList.add("hidden"));

document.getElementById("resetDayBtn").addEventListener("click", () => {
  if (confirm("هل أنت متأكد من تصفير جميع مبيعات اليوم؟")) {
    sales = [];
    saveData();
    reportModal.classList.add("hidden");
  }
});

// أحداث مساعدة
document.getElementById("clearCartBtn").addEventListener("click", () => {
  cart = [];
  renderCart();
});
searchInput.addEventListener("input", renderProducts);
discountInput.addEventListener("input", renderCart);

// تشغيل أولي
renderCategories();
renderProducts();
renderCart();
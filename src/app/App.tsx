import { Suspense, lazy } from 'react';
import { HashRouter, Route, Routes } from 'react-router';
import { Layout } from '@/shared/layout/Layout';
import { AdminLayout } from '@/features/admin/AdminLayout';
import { StorageBanner } from '@/shared/layout/StorageBanner';
import { PageLoading } from '@/shared/ui/primitives';

const HomePage = lazy(() => import('@/pages/HomePage').then((module) => ({ default: module.HomePage })));
const CatalogPage = lazy(() => import('@/pages/CatalogPage').then((module) => ({ default: module.CatalogPage })));
const ProductPage = lazy(() => import('@/pages/ProductPage').then((module) => ({ default: module.ProductPage })));
const CartPage = lazy(() => import('@/pages/CartPage').then((module) => ({ default: module.CartPage })));
const CheckoutPage = lazy(() => import('@/pages/CheckoutPage').then((module) => ({ default: module.CheckoutPage })));
const LoginPage = lazy(() => import('@/pages/LoginPage').then((module) => ({ default: module.LoginPage })));
const RegisterPage = lazy(() => import('@/pages/RegisterPage').then((module) => ({ default: module.RegisterPage })));
const ProfilePage = lazy(() => import('@/pages/ProfilePage').then((module) => ({ default: module.ProfilePage })));
const OrderPage = lazy(() => import('@/pages/OrderPage').then((module) => ({ default: module.OrderPage })));
const HelpPage = lazy(() => import('@/pages/DemoPage').then((module) => ({ default: module.DemoPage })));
const AdminLoginPage = lazy(() => import('@/pages/AdminLoginPage').then((module) => ({ default: module.AdminLoginPage })));
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage').then((module) => ({ default: module.AdminDashboardPage })));
const AdminProductsPage = lazy(() => import('@/pages/admin/AdminProductsPage').then((module) => ({ default: module.AdminProductsPage })));
const AdminCategoriesPage = lazy(() => import('@/pages/admin/AdminCategoriesPage').then((module) => ({ default: module.AdminCategoriesPage })));
const AdminSettingsPage = lazy(() => import('@/pages/admin/AdminSettingsPage').then((module) => ({ default: module.AdminSettingsPage })));
const AdminBackupPage = lazy(() => import('@/pages/admin/AdminBackupPage').then((module) => ({ default: module.AdminBackupPage })));
const AdminOrdersPage = lazy(() => import('@/pages/admin/AdminOrdersPage').then((module) => ({ default: module.AdminOrdersPage })));
const DeliveryPage = lazy(() => import('@/pages/InfoPages').then((m) => ({ default: m.DeliveryPage })));
const AboutPage = lazy(() => import('@/pages/InfoPages').then((m) => ({ default: m.AboutPage })));
const FavoritesPage = lazy(() => import('@/pages/FavoritesPage').then((m) => ({ default: m.FavoritesPage })));
const ContactsPage = lazy(() => import('@/pages/ContactsPage').then((m) => ({ default: m.ContactsPage })));
const FaqPage = lazy(() => import('@/pages/FaqPage').then((m) => ({ default: m.FaqPage })));
const PrivacyPage = lazy(() => import('@/pages/LegalPages').then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import('@/pages/LegalPages').then((m) => ({ default: m.TermsPage })));
const OfferPage = lazy(() => import('@/pages/LegalPages').then((m) => ({ default: m.OfferPage })));
const NewsListPage = lazy(() => import('@/pages/NewsPage').then((m) => ({ default: m.NewsListPage })));
const NewsArticlePage = lazy(() => import('@/pages/NewsPage').then((m) => ({ default: m.NewsArticlePage })));
const MailPage = lazy(() => import('@/pages/MailPage').then((m) => ({ default: m.MailPage })));
const ComparePage = lazy(() => import('@/pages/ComparePage').then((m) => ({ default: m.ComparePage })));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })));

/** HashRouter позволяет открывать production-сборку в статическом хостинге без серверных rewrite-правил. */
export function App() {
  return (
    <HashRouter>
      <StorageBanner />
      <Suspense fallback={<PageLoading label="Загружаем страницу…" />}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="catalog" element={<CatalogPage />} />
            <Route path="product/:slug" element={<ProductPage />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="favorites" element={<FavoritesPage />} />
            <Route path="profile/orders/:orderId" element={<OrderPage />} />
            <Route path="demo" element={<HelpPage />} />
            <Route path="help" element={<HelpPage />} />
            <Route path="delivery" element={<DeliveryPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="contacts" element={<ContactsPage />} />
            <Route path="faq" element={<FaqPage />} />
            <Route path="privacy" element={<PrivacyPage />} />
            <Route path="terms" element={<TermsPage />} />
            <Route path="offer" element={<OfferPage />} />
            <Route path="news" element={<NewsListPage />} />
            <Route path="news/:slug" element={<NewsArticlePage />} />
            <Route path="mail" element={<MailPage />} />
            <Route path="compare" element={<ComparePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route path="admin/login" element={<AdminLoginPage />} />
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
            <Route path="backup" element={<AdminBackupPage />} />
          </Route>
        </Routes>
      </Suspense>
    </HashRouter>
  );
}



import { BrowserRouter, Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { AccountPage } from './pages/AccountPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ConfirmationPage } from './pages/ConfirmationPage';
import { CustomizePage } from './pages/CustomizePage';
import { HomePage } from './pages/HomePage';
import { StudioPage } from './pages/StudioPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProductPage } from './pages/ProductPage';
import { ShopPage } from './pages/ShopPage';
import { SignUpPage } from './pages/SignUpPage';
import { AuthProvider } from './state/AuthContext';
import { CartProvider } from './state/CartContext';
import { OrderProvider } from './state/OrderContext';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <OrderProvider>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<HomePage />} />
                <Route path="shop" element={<ShopPage />} />
                <Route path="product/:id" element={<ProductPage />} />
                <Route path="customize" element={<StudioPage />} />
                <Route path="customize/:id" element={<CustomizePage />} />
                <Route path="cart" element={<CartPage />} />
                <Route path="checkout" element={<CheckoutPage />} />
                <Route path="order-confirmation" element={<ConfirmationPage />} />
                <Route path="account" element={<AccountPage />} />
                <Route path="account/login" element={<LoginPage />} />
                <Route path="account/signup" element={<SignUpPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </OrderProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

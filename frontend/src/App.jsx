import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Layout from "./Layout";
import Home from "./Pages/Home";
import Cart from "./Pages/Cart";
import Wishlist from "./Pages/Wishlist";
import Profile from "./Profile";
import Login from "./Login";
import Register from "./Register";
import Error from "./Error";
import ProtectedRoute from "./components/ProtectedRoute";
import GuestRoute from "./components/GuestRoute";
import { Toaster } from "react-hot-toast";
import ProductListing from "./Pages/ProductListing";
import ProductDetail from "./Pages/ProductDetails";
import { AuthPromptProvider } from "./context/AuthPromptContext";
import { CartProvider } from "./context/CartContext";
import { WishlistProvider } from "./context/WishlistContext";
import Admin from "./components/Admin";
import Checkout from "./Pages/Checkout";
import Payment from "./Pages/Payment";

function App() {
  const CATEGORIES = [
    { slug: "women", title: "Women" },
    { slug: "men", title: "Men" },
    { slug: "kids", title: "Kids" },
    { slug: "beauty", title: "Beauty" },
  ];
  return (
    <BrowserRouter>
      <AuthProvider>
        <AuthPromptProvider>
          <CartProvider>
            <WishlistProvider>
              <Toaster
                position="top-right"
                toastOptions={{
                  // Applies to every toast
                  style: {
                    borderRadius: "0",
                    color: "#fff",
                    fontSize: "14px",
                  },
                  success: {
                    style: { background: "#15803d" }, // green-700
                    iconTheme: { primary: "#fff", secondary: "#15803d" },
                  },
                  error: {
                    style: { background: "#b91c1c" }, // red-700
                    iconTheme: { primary: "#fff", secondary: "#b91c1c" },
                  },
                }}
              />
              <Routes>
                <Route element={<Layout />}>
                  <Route index element={<Home />} />
                  {CATEGORIES.map((c) => (
                    <Route
                      key={c.slug}
                      path={c.slug}
                      element={<ProductListing category={c.slug} title={c.title} />}
                    />
                  ))}
                  <Route path="product/:slug" element={<ProductDetail />} />

                  <Route element={<ProtectedRoute />}>
                    <Route path="cart" element={<Cart />} />
                    <Route path="checkout" element={<Checkout />} />
                    <Route path="checkout/pay/:orderNumber" element={<Payment />} />
                    <Route path="wishlist" element={<Wishlist />} />
                    <Route path="profile" element={<Profile />} />
                  </Route>

                  <Route path="*" element={<Error />} />
                </Route>

                <Route element={<GuestRoute />}>
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                </Route>

                <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
                  <Route path="admin" element={<Admin />} />
                </Route>
                
              </Routes>
            </WishlistProvider>
          </CartProvider>
        </AuthPromptProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
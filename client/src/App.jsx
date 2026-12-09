import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";

import Hero from "./components/Hero";
import Shop from "./components/Shop";
import AuthLayout from "./components/AuthLayout";
import FeaturedCollections from "./components/FeaturedCollections";
import WhyTheCozyStitch from "./components/WhyTheCozyStitch";
import Newsletter from "./components/Newsletter";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import ScrollProgress from "./components/ScrollProgress";
import ShopByFeeling from "./components/ShopByFeeling";


const Register = lazy(() => import("./pages/Register"));
const Login = lazy(() => import("./pages/Login"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));

const ProductDetails = lazy(() => import("./pages/ProductDetails"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/CheckOut"));
const OrderSuccess = lazy(() => import("./pages/OrderSuccess"));
const OrderHistory = lazy(() => import("./pages/OrderHistory"));
const Profile = lazy(() => import("./pages/Profile"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminProducts = lazy(() => import("./pages/AdminProducts"));
const Collections = lazy(() => import("./pages/Collections"));
const Wishlist = lazy(() => import("./pages/Wishlist"));


function Home() {
  return (
    <>
      <Hero />
      <ShopByFeeling />
      <FeaturedCollections />
      <WhyTheCozyStitch />
      <Newsletter />
    </>
  );
}

function PageTransition({ children }) {
  return <div className="page-transition">{children}</div>;
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, [pathname]);

  return null;
}

function AnimatedRoutes() {
  const location = useLocation();

  //*AUTHENTICATION PAGES
  const isAuthPage =
    location.pathname === "/login" ||
    location.pathname === "/register" ||
    location.pathname === "/forgot-password" ||
    location.pathname.startsWith("/reset-password/");

  //*ADMIN PAGES
  const isAdminPage = location.pathname.startsWith("/admin");

  //*CUSTOMER LAYOUT
  const showCustomerLayout = !isAuthPage && !isAdminPage;

  return (
    <>
      {/* CUSTOMER NAVBAR */}
      {showCustomerLayout && <Navbar />}

      {/* CUSTOMER SCROLL PROGRESS */}
      {showCustomerLayout && <ScrollProgress />}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={location.pathname}
          className="route-transition"
          initial={{ opacity: 0, y: 18, scale: 0.995 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.998 }}
          transition={{
            duration: 0.42,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <Suspense
            fallback={
              <div className="route-loading" role="status">
                Preparing your handmade experience...
              </div>
            }
          >
            <Routes location={location}>
              {/* HOME */}
              <Route
                path="/"
                element={
                  <PageTransition>
                    <Home />
                  </PageTransition>
                }
              />

              {/* SHOP */}
              <Route
                path="/shop"
                element={
                  <PageTransition>
                    <Shop />
                  </PageTransition>
                }
              />

              {/* COLLECTIONS */}
              <Route
                path="/collections"
                element={
                  <PageTransition>
                    <Collections />
                  </PageTransition>
                }
              />

              {/* AUTHENTICATION */}
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route
                  path="/reset-password/:token"
                  element={<ResetPassword />}
                />
              </Route>

              {/* PRODUCTS */}
              <Route
                path="/product/:id"
                element={
                  <PageTransition>
                    <ProductDetails />
                  </PageTransition>
                }
              />

              {/* WISHLIST */}
              <Route
                path="/wishlist"
                element={
                  <PageTransition>
                    <Wishlist />
                  </PageTransition>
                }
              />

              {/* CART */}
              <Route
                path="/cart"
                element={
                  <PageTransition>
                    <Cart />
                  </PageTransition>
                }
              />

              {/* CHECKOUT */}
              <Route
                path="/checkout"
                element={
                  <PageTransition>
                    <Checkout />
                  </PageTransition>
                }
              />

              {/* ORDER SUCCESS */}
              <Route
                path="/order-success"
                element={
                  <PageTransition>
                    <OrderSuccess />
                  </PageTransition>
                }
              />

              {/* CUSTOMER ORDERS */}
              <Route
                path="/orders"
                element={
                  <PageTransition>
                    <OrderHistory />
                  </PageTransition>
                }
              />

              {/* PROFILE */}
              <Route
                path="/profile"
                element={
                  <PageTransition>
                    <Profile />
                  </PageTransition>
                }
              />

              {/* ADMIN DASHBOARD */}
              <Route
                path="/admin"
                element={
                  <PageTransition>
                    <AdminDashboard />
                  </PageTransition>
                }
              />

              {/* ADMIN PRODUCTS */}
              <Route
                path="/admin/products"
                element={
                  <PageTransition>
                    <AdminProducts />
                  </PageTransition>
                }
              />
              
            </Routes>
          </Suspense>
        </motion.div>
      </AnimatePresence>

      {/* CUSTOMER FOOTER */}
      {showCustomerLayout && <Footer />}
    </>
  );
}

function App() {
  return (
  
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <ScrollToTop />
          <AnimatedRoutes />
        </BrowserRouter>
      </MotionConfig>
  );
}

export default App;

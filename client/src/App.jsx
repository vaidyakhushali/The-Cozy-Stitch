import { lazy, Suspense, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
  Navigate,
} from "react-router-dom";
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
import LoadingScreen from "./components/LoadingScreen";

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
const AdminOrders = lazy(() => import("./pages/AdminOrders"));
const AdminInventory = lazy(() => import("./pages/AdminInventory"));
const AdminCustomOrders = lazy(() => import("./pages/AdminCustomOrders"));
const CustomOrders = lazy(() => import("./pages/CustomOrders"));

//*GET AUTHENTICATION DETAILS
const getAuthDetails = () => {
  const token = localStorage.getItem("token");

  try {
    const user = JSON.parse(localStorage.getItem("user") || "null");

    return { token, user };
  } catch {
    return { token: null, user: null };
  }
};

//*PROTECTED ROUTE
function ProtectedRoute({ children, role }) {
  const location = useLocation();
  const { token, user } = getAuthDetails();

  //*NOT LOGGED IN
  if (!token || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const userRole = user.role?.toLowerCase();

  //*ADMIN ONLY ROUTES
  if (role === "admin" && userRole !== "admin") {
    return <Navigate to="/" replace />;
  }

  //*CUSTOMER ONLY ROUTES
  if (role === "customer" && userRole === "admin") {
    return <Navigate to="/admin" replace />;
  }

  return children;
}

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
      {showCustomerLayout && <Navbar />}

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
          <Suspense fallback={<LoadingScreen />}>
          
            <Routes location={location}>
              {/* CUSTOMER HOME */}
              <Route path="/" element={<Home />} />

              {/* SHOP */}
              <Route path="/shop" element={<Shop />} />

              {/* COLLECTIONS */}
              <Route path="/collections" element={<Collections />} />

              {/* CUSTOM ORDERS */}
              <Route path="/custom-orders" element={<CustomOrders />} />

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
              <Route path="/product/:id" element={<ProductDetails />} />

              {/* WISHLIST */}
              <Route path="/wishlist" element={<Wishlist />} />

              {/* CART */}
              <Route path="/cart" element={<Cart />} />

              {/* CUSTOMER CHECKOUT */}
              <Route
                path="/checkout"
                element={
                  <ProtectedRoute role="customer">
                    <Checkout />
                  </ProtectedRoute>
                }
              />

              {/* ORDER SUCCESS */}
              <Route path="/order-success" element={<OrderSuccess />} />

              {/* CUSTOMER ORDERS */}
              <Route
                path="/orders"
                element={
                  <ProtectedRoute role="customer">
                    <OrderHistory />
                  </ProtectedRoute>
                }
              />

              {/* CUSTOMER PROFILE */}
              <Route
                path="/profile"
                element={
                  <ProtectedRoute role="customer">
                    <Profile />
                  </ProtectedRoute>
                }
              />

              {/* ADMIN DASHBOARD */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute role="admin">
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              {/* ADMIN PRODUCTS */}
              <Route
                path="/admin/products"
                element={
                  <ProtectedRoute role="admin">
                    <AdminProducts />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/orders"
                element={
                  <ProtectedRoute role="admin">
                    <AdminOrders />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/inventory"
                element={
                  <ProtectedRoute role="admin">
                    <AdminInventory />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/custom-orders"
                element={
                  <ProtectedRoute role="admin">
                    <AdminCustomOrders />
                  </ProtectedRoute>
                }
              />

              {/* ADMIN DASHBOARD */}
              {/* UNKNOWN ROUTES */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </motion.div>
      </AnimatePresence>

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

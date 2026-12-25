import {BrowserRouter,Navigate,Route,Routes} from "react-router-dom";
import {AuthProvider,useAuth} from "./context/AuthContext";
import PublicHome from "./pages/public/PublicHome";
import PublicShop from "./pages/public/PublicShop";
import UserManagement from "./pages/central/UserManagement";
import CentralWarehouse from "./pages/central/CentralWarehouse";
import PlatformWebsite from "./pages/central/PlatformWebsite";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import CentralDashboard from "./pages/central/CentralDashboard";
import ShopDashboard from "./pages/shopkeeper/ShopDashboard";
import Inventory from "./pages/shopkeeper/Inventory";
import CustomerHome from "./pages/customer/CustomerHome";
import MyOrders from "./pages/customer/MyOrders";
import {CentralSetupPage,ShopStockPage,StaffPage,ExtrasPage,ReceiptsPage} from "./pages/StockPages";
import {ProfilePage,EarningsPage} from "./pages/AccountPages";
import Transfers from "./pages/shopkeeper/Transfers";
import Recipes from "./pages/shopkeeper/Recipes";
import {POSPage,PaymentPage,DeliveryPage,SubscriptionPage,ReportsPage,ProductCataloguePage,ShopOrdersPage,DeliveryPersonnelPage,ShopWebsitePage} from "./pages/business/BusinessPages";

function RoleRedirect(){const {user}=useAuth();const destinations={CENTRAL_MANAGER:"/central",SHOPKEEPER:"/shop",CUSTOMER:"/customer",DELIVERY_PERSONNEL:"/delivery"};return <Navigate to={destinations[user?.role]||"/login"} replace/>;}
function AppRoutes(){return <Routes>
  <Route path="/" element={<PublicHome/>}/><Route path="/store/:shopId" element={<PublicShop/>}/><Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/>
  <Route element={<ProtectedRoute/>}><Route path="/dashboard" element={<RoleRedirect/>}/><Route element={<DashboardLayout/>}><Route path="/profile" element={<ProfilePage/>}/>
    <Route element={<ProtectedRoute allowedRoles={["CENTRAL_MANAGER"]}/> }>
      <Route path="/central" element={<CentralDashboard/>}/><Route path="/central/setup" element={<CentralSetupPage/>}/><Route path="/central/shops" element={<UserManagement/>}/><Route path="/central/users" element={<UserManagement/>}/><Route path="/central/warehouse" element={<CentralWarehouse/>}/><Route path="/central/website" element={<PlatformWebsite/>}/><Route path="/central/products" element={<CentralWarehouse/>}/><Route path="/central/suppliers" element={<CentralWarehouse/>}/><Route path="/central/transfers" element={<Transfers central/>}/><Route path="/central/subscriptions" element={<SubscriptionPage/>}/><Route path="/central/reports" element={<ReportsPage central/>}/>
    </Route>
    <Route element={<ProtectedRoute allowedRoles={["SHOPKEEPER"]}/> }>
      <Route path="/shop" element={<ShopDashboard/>}/><Route path="/shop/stock" element={<ShopStockPage/>}/><Route path="/shop/staff" element={<StaffPage/>}/><Route path="/shop/extras" element={<ExtrasPage/>}/><Route path="/shop/receipts" element={<ReceiptsPage/>}/><Route path="/shop/inventory" element={<Inventory/>}/><Route path="/shop/sales" element={<POSPage/>}/><Route path="/shop/products" element={<ProductCataloguePage/>}/><Route path="/shop/recipes" element={<Recipes/>}/><Route path="/shop/orders" element={<ShopOrdersPage/>}/><Route path="/shop/transfers" element={<Transfers/>}/><Route path="/shop/delivery" element={<DeliveryPage/>}/><Route path="/shop/payments" element={<PaymentPage/>}/><Route path="/shop/reports" element={<ReportsPage/>}/><Route path="/shop/settings" element={<ShopWebsitePage/>}/>
    </Route>
    <Route element={<ProtectedRoute allowedRoles={["CUSTOMER"]}/> }><Route path="/customer" element={<CustomerHome/>}/><Route path="/customer/orders" element={<MyOrders/>}/><Route path="/customer/profile" element={<ProfilePage/>}/></Route>
    <Route element={<ProtectedRoute allowedRoles={["DELIVERY_PERSONNEL"]}/> }><Route path="/delivery" element={<DeliveryPersonnelPage/>}/><Route path="/delivery/assignments" element={<DeliveryPersonnelPage/>}/><Route path="/delivery/earnings" element={<EarningsPage/>}/></Route>
  </Route></Route><Route path="*" element={<Navigate to="/" replace/>}/>
</Routes>;}
export default function App(){return <BrowserRouter><AuthProvider><AppRoutes/></AuthProvider></BrowserRouter>;}

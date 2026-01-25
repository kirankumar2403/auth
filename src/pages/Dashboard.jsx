import React, { useState, useEffect } from 'react';
import {
  PlusCircle,
  Table as TableIcon,
  User,
  Link as LinkIcon,
  AlertCircle,
  TrendingUp,
  Clock,
  LogOut,
  LayoutDashboard,
  BarChart3,
  Trash2,
  ExternalLink
} from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

// ==========================================
// API UTILS
// ==========================================
const API_URL = "http://localhost:5000/api";

// ==========================================
// SUB-COMPONENTS
// ==========================================

const SidebarItem = ({ icon: Icon, label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center space-x-3 px-6 py-4 transition-all duration-200 ${isActive
      ? "bg-blue-600 text-white border-r-4 border-blue-400"
      : "text-gray-400 hover:bg-gray-800 hover:text-white"
      }`}
  >
    <Icon size={20} />
    <span className="font-medium">{label}</span>
  </button>
);

const SectionHeader = ({ title, subtitle }) => (
  <div className="mb-8">
    <h2 className="text-3xl font-bold text-gray-800">{title}</h2>
    <p className="text-gray-500 mt-1">{subtitle}</p>
  </div>
);

// 1. ADD URL SECTION
const AddUrlSection = () => {
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const storedUser = localStorage.getItem('user');
      const user = storedUser ? JSON.parse(storedUser) : null;

      const res = await fetch(`${API_URL}/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
  product_url: url,
  name,
  userId: user?.id || user?._id
}),

      });


      const data = await res.json();
      if (res.ok) {
        setMessage({ type: "success", text: "Product added successfully!" });
        setUrl("");
        setName("");
      } else {
        setMessage({ type: "error", text: data.message || "Failed to add product" });
      }
    } catch (error) {
      setMessage({ type: "error", text: "Network error" });
    }
    setLoading(false);
  };

  return (
    <div className="max-w-xl">
      <SectionHeader title="Add New Product" subtitle="Track a new product by its URL" />

      <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Product Name (Optional)</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Wireless Headphones"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Product URL</label>
            <div className="relative">
              <LinkIcon className="absolute left-3 top-3.5 text-gray-400" size={18} />
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/product..."
                className="w-full pl-10 pr-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
              />
            </div>
          </div>

          {message && (
            <div className={`p-4 rounded-lg flex items-center ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
              <AlertCircle size={18} className="mr-2" />
              {message.text}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold py-3 px-6 rounded-lg hover:from-blue-700 hover:to-indigo-700 transform hover:scale-[1.02] transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed shadow-md"
          >
            {loading ? "Adding..." : "Start Tracking"}
          </button>
        </form>
      </div>
    </div>
  );
};

// 2. LIVE PRICES SECTION
const LivePricesSection = () => {
  const [products, setProducts] = useState([]);

  // Poll for updates every 2 seconds
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch(`${API_URL}/products`);
        const data = await res.json();
        setProducts(data);
      } catch (error) {
        console.error("Fetch error:", error);
      }
    };

    fetchProducts();
    const interval = setInterval(fetchProducts, 2000); // 2 seconds poll
    return () => clearInterval(interval);
  }, []);

  return (
    <div>
      <SectionHeader title="Live Price Updates" subtitle="Real-time monitoring of your tracked products" />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((product) => {
          return (
            <div key={product._id} className="bg-white p-6 rounded-xl shadow-md border border-gray-100 hover:shadow-lg transition-shadow">
              

              <h3 className="font-semibold text-gray-800 text-lg mb-1 truncate" title={product.last_title || 'Untitled Product'}>{product.last_title || 'Untitled Product'}</h3>
              <p className="text-gray-400 text-sm mb-4 truncate">{product.product_url}</p>

              <div className="flex items-end justify-between mt-auto">
                <div>
                  <span className="text-gray-400 text-xs uppercase tracking-wide">Current Price</span>
                  <div className="text-3xl font-bold text-gray-900">
  {product.last_price != null
    ? `₹${product.last_price.toFixed(2)}`
    : '—'}
</div>

                </div>
                <div className="text-xs text-gray-400">
                  Updated just now
                </div>
              </div>
            </div>
          );
        })}
        {products.length === 0 && (
          <div className="col-span-full py-12 text-center text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-300">
            No products tracked yet. Go to "Add URL" to start.
          </div>
        )}
      </div>
    </div>
  );
};

// 3. PRODUCT TABLES SECTION
const ProductTableSection = () => {
  const [products, setProducts] = useState([]);
  const [selectedView, setSelectedView] = useState('table'); // 'table' or 'charts'

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch(`${API_URL}/products`);
        const data = await res.json();
        setProducts(data);
      } catch (error) {
        console.error("Fetch error:", error);
      }
    };
    fetchProducts();
    const interval = setInterval(fetchProducts, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, []);

  // Prepare chart data
  const chartData = products
    .filter(p => p.last_price != null)
    .map(p => ({
      name: (p.last_title || 'Untitled').substring(0, 20) + (p.last_title?.length > 20 ? '...' : ''),
      price: p.last_price,
      fullName: p.last_title || 'Untitled Product'
    }))
    .sort((a, b) => b.price - a.price);

  const priceStats = {
    total: products.length,
    withPrice: products.filter(p => p.last_price != null).length,
    active: products.filter(p => p.active).length,
    avgPrice: products.filter(p => p.last_price != null).reduce((sum, p) => sum + p.last_price, 0) / products.filter(p => p.last_price != null).length || 0
  };

  const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#ef4444'];

  return (
    <div className="w-full space-y-6">
      <div className="flex items-center justify-between">
        <SectionHeader title="Product Inventory" subtitle="Detailed view and analytics of all tracked items" />
        <div className="flex gap-2">
          <button
            onClick={() => setSelectedView('table')}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              selectedView === 'table'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            <TableIcon size={18} className="inline mr-2" />
            Table
          </button>
          <button
            onClick={() => setSelectedView('charts')}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              selectedView === 'charts'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            <BarChart3 size={18} className="inline mr-2" />
            Charts
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="text-sm text-gray-500 mb-1">Total Products</div>
          <div className="text-3xl font-bold text-gray-900">{priceStats.total}</div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="text-sm text-gray-500 mb-1">With Prices</div>
          <div className="text-3xl font-bold text-green-600">{priceStats.withPrice}</div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="text-sm text-gray-500 mb-1">Active Tracking</div>
          <div className="text-3xl font-bold text-blue-600">{priceStats.active}</div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="text-sm text-gray-500 mb-1">Avg Price</div>
          <div className="text-3xl font-bold text-purple-600">
            {priceStats.avgPrice > 0 ? `₹${priceStats.avgPrice.toFixed(2)}` : '—'}
          </div>
        </div>
      </div>

      {/* Charts View */}
      {selectedView === 'charts' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Bar Chart */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Price Comparison</h3>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="name" 
                    angle={-45}
                    textAnchor="end"
                    height={100}
                    fontSize={12}
                  />
                  <YAxis />
                  <Tooltip 
                    formatter={(value) => `₹${value.toFixed(2)}`}
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                  />
                  <Legend />
                  <Bar dataKey="price" fill="#3b82f6" name="Price (₹)" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-gray-400">
                No price data available
              </div>
            )}
          </div>

          {/* Pie Chart */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Status Distribution</h3>
            {products.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Active', value: priceStats.active, color: COLORS[4] },
                      { name: 'Inactive', value: priceStats.total - priceStats.active, color: COLORS[5] }
                    ]}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {[
                      { name: 'Active', value: priceStats.active },
                      { name: 'Inactive', value: priceStats.total - priceStats.active }
                    ].map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === 0 ? COLORS[4] : COLORS[5]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-gray-400">
                No data available
              </div>
            )}
          </div>
        </div>
      )}

      {/* Table View */}
      {selectedView === 'table' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">URL</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Checked</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date Added</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {products.map((product) => (
                  <tr key={product._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900 max-w-xs truncate" title={product.last_title || 'Untitled Product'}>
                        {product.last_title || 'Untitled Product'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <a 
                        href={product.product_url} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="text-sm text-blue-600 hover:underline flex items-center gap-1 max-w-xs truncate"
                        title={product.product_url}
                      >
                        <ExternalLink size={14} />
                        <span className="truncate">{product.product_url.substring(0, 40)}...</span>
                      </a>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 font-bold">
                        {product.last_price != null ? `₹${product.last_price.toFixed(2)}` : (
                          <span className="text-gray-400">—</span>
                        )}
                      </div>
                      {product.last_error && (
                        <div className="text-xs text-red-500 mt-1" title={product.last_error}>
                          Error
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-500">
                        {product.last_checked 
                          ? new Date(product.last_checked).toLocaleString() 
                          : 'Never'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-500">
                        {product.createdAt ? new Date(product.createdAt).toLocaleDateString() : '—'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        product.active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {product.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        className="text-red-600 hover:text-red-900 flex items-center gap-1"
                        title="Delete product"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
                {products.length === 0 && (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center text-gray-400">
                      No Data Available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

// 4. PROFILE SECTION
const ProfileSection = () => {
  const [user, setUser] = useState({ name: "Guest", email: "guest@example.com" });

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  return (
    <div className="max-w-2xl">
      <SectionHeader title="My Profile" subtitle="Manage your account settings" />

      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 h-32"></div>
        <div className="px-8 pb-8">
          <div className="relative -mt-16 mb-6">
            <div className="w-32 h-32 rounded-full border-4 border-white bg-white shadow-md flex items-center justify-center text-4xl font-bold text-blue-600">
              {user.picture ? (
                <img src={user.picture} alt="Profile" className="w-full h-full rounded-full object-cover" />
              ) : (
                user.name ? user.name.charAt(0).toUpperCase() : "G"
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-500">Full Name</label>
              <div className="mt-1 text-xl font-semibold text-gray-900">{user.name || user.fullName}</div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500">Email Address</label>
              <div className="mt-1 text-lg text-gray-900">{user.email}</div>
            </div>
            <div className="pt-6 border-t border-gray-100">
              <button className="text-blue-600 hover:text-blue-800 font-medium text-sm">
                Edit Profile details
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// MAIN DASHBOARD LAYOUT
// ==========================================

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState("add-url");

  const handleLogout = () => {
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  const renderContent = () => {
    switch (activeTab) {
      case "add-url": return <AddUrlSection />;
      case "live-prices": return <LivePricesSection />;
      case "products": return <ProductTableSection />;
      case "profile": return <ProfileSection />;
      default: return <AddUrlSection />;
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50 font-sans">
      {/* SIDEBAR */}
      <aside className="w-72 bg-gray-900 text-white flex flex-col shadow-2xl z-10">
        <div className="p-6 flex items-center space-x-3 border-b border-gray-800">
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/30">
            <LayoutDashboard size={24} className="text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">PriceTrack</span>
        </div>

        <nav className="flex-1 py-6 space-y-1">
          <SidebarItem
            icon={PlusCircle}
            label="Add URL"
            isActive={activeTab === 'add-url'}
            onClick={() => setActiveTab('add-url')}
          />
          <SidebarItem
            icon={TrendingUp}
            label="Live Prices"
            isActive={activeTab === 'live-prices'}
            onClick={() => setActiveTab('live-prices')}
          />
          <SidebarItem
            icon={TableIcon}
            label="Product Tables"
            isActive={activeTab === 'products'}
            onClick={() => setActiveTab('products')}
          />
          <SidebarItem
            icon={User}
            label="Profile"
            isActive={activeTab === 'profile'}
            onClick={() => setActiveTab('profile')}
          />
        </nav>

        <div className="p-6 border-t border-gray-800">
          <button
            onClick={handleLogout}
            className="flex items-center space-x-3 text-gray-400 hover:text-red-400 transition-colors w-full"
          >
            <LogOut size={20} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 overflow-y-auto">
        <header className="bg-white shadow-sm border-b border-gray-100 px-8 py-5 flex justify-between items-center sticky top-0 z-10 glass">
          <div className="text-gray-500 text-sm">
            Dashboard / <span className="text-blue-600 font-medium capitalize">{activeTab.replace('-', ' ')}</span>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center text-gray-500 text-sm">
              <Clock size={16} className="mr-2" />
              {new Date().toLocaleDateString()}
            </div>
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;

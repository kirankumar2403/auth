import React, { useEffect, useState } from 'react';// Adjust the path as needed

// =================================================================
// 1. Sidebar Components
// =================================================================

const NavItem = ({ icon, text, isActive }) => {
  const baseClasses = "flex items-center p-3 rounded-lg text-sm transition-colors duration-200 cursor-pointer mb-1";
  const activeClasses = "bg-gray-700 font-semibold text-white";
  const inactiveClasses = "text-gray-300 hover:bg-gray-700 hover:text-white";

  return (
    <a 
      href="#" // Replace with <Link to="/app/..." /> if using React Router
      className={`${baseClasses} ${isActive ? activeClasses : inactiveClasses}`}
    >
      <span className="mr-3 text-lg">{icon}</span>
      {text}
    </a>
  );
};

const Sidebar = ({ activeSection }) => {
  const [user, setUser] = useState({ name: "Guest", email: "guest@example.com", avatarInitial: "G" });

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      parsedUser.avatarInitial = parsedUser.name
        ? parsedUser.name.split(' ').map(n => n[0]).join('').toUpperCase()
        : 'G';
      setUser(parsedUser);
    }
  }, []);

  const navItems = [
    { text: 'Dashboard', icon: '⌂' },
    { text: 'Transactions', icon: '📋' },
    { text: 'Budgets', icon: '💰' },
    { text: 'Tax Estimator', icon: '🧮' },
    { text: 'Reports', icon: '📊' },
  ];

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    window.location.href = '/'; // redirect to login
  };

  return (
    <aside className="w-64 bg-gray-800 text-white p-4 h-screen fixed flex flex-col">
      {/* Logo/Title */}
      <div className="mb-8 mt-2">
        <h1 className="text-2xl font-bold tracking-wider">TaxPal</h1>
      </div>

      {/* Navigation Links */}
      <nav className="flex-grow">
        {navItems.map((item) => (
          <NavItem
            key={item.text}
            icon={item.icon}
            text={item.text}
            isActive={item.text === activeSection}
          />
        ))}
      </nav>

      {/* User Profile and Settings */}
      <div className="mt-auto border-t border-gray-700 pt-4">
        <div className="flex items-center p-2 rounded-lg bg-gray-700/50 mb-4">
          <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-sm font-bold mr-3">
            {user.avatarInitial}
          </div>
          <div>
            <p className="text-sm font-medium">{user.name}</p>
            <p className="text-xs text-gray-400">{user.email}</p>
          </div>
        </div>
        <div className="flex justify-between text-sm text-gray-300">
          <a href="#" className="hover:text-white transition-colors duration-200 flex items-center">⚙️ Settings</a>
          <button
            onClick={handleLogout}
            className="hover:text-red-400 transition-colors duration-200 flex items-center"
          >
            → Logout
          </button>
        </div>
      </div>
    </aside>
  );
};

// =================================================================
// 2. Main Content Components
// =================================================================

const MetricCard = ({ title, value, subText, icon, color }) => {
  const textColor = color === 'green' ? 'text-green-500' : 
                    color === 'red' ? 'text-red-500' : 
                    'text-gray-500';

  return (
    <div className="bg-white p-4 rounded-lg shadow-md flex-1 min-w-[200px] border border-gray-100">
      <div className="flex justify-between items-start">
        <h3 className="text-gray-500 text-sm font-medium">{title}</h3>
        <span className="text-gray-400 text-lg">{icon}</span>
      </div>
      <p className="text-2xl font-semibold text-gray-900 mt-1">{value}</p>
      <p className={`text-sm mt-2 ${textColor}`}>{subText}</p>
    </div>
  );
};

const IncomeVsExpensesChart = () => (
  <div className="bg-white p-6 rounded-lg shadow-md flex-grow border border-gray-100">
    <h3 className="text-xl font-semibold text-gray-800 mb-4">Income vs Expenses</h3>
    <div className="flex space-x-2 text-sm text-gray-500 mb-4">
        <span className="font-semibold text-gray-800 border-b-2 border-blue-600 cursor-pointer">Year</span>
        <span className="cursor-pointer hover:text-gray-700">Quarter</span>
        <span className="cursor-pointer hover:text-gray-700">Month</span>
    </div>
    <div className="flex justify-center items-center h-72 bg-gray-50 rounded text-gray-400 border border-dashed border-gray-300">
        Bar Chart Component Placeholder
    </div>
  </div>
);

const ExpenseBreakdown = () => (
  <div className="bg-white p-6 rounded-lg shadow-md w-96 border border-gray-100">
    <h3 className="text-xl font-semibold text-gray-800 mb-4">Expense Breakdown</h3>
    <div className="flex justify-center items-center h-40 mb-6">
        <div className="w-32 h-32 rounded-full bg-gradient-to-tr from-green-500 via-blue-500 to-purple-500"></div>
    </div>
    <ul className="space-y-2">
        <li className="flex justify-between text-sm text-gray-700 items-center">
            <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-blue-600 mr-2"></span>Rent/Mortgage</span>
            <span className="font-medium">32%</span>
        </li>
        <li className="flex justify-between text-sm text-gray-700 items-center">
            <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-red-500 mr-2"></span>Business Expenses</span>
            <span className="font-medium">20%</span>
        </li>
        <li className="flex justify-between text-sm text-gray-700 items-center">
            <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-yellow-500 mr-2"></span>Utilities</span>
            <span className="font-medium">15%</span>
        </li>
    </ul>
  </div>
);

const RecentTransactions = () => (
  <div className="bg-white p-6 rounded-lg shadow-md mt-6 border border-gray-100">
      <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold text-gray-800">Recent Transactions</h3>
          <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">View All</button>
      </div>
      
      <table className="min-w-full divide-y divide-gray-200">
          <thead>
              <tr>
                  {['Date', 'Description', 'Category', 'Amount', 'Type'].map(header => (
                      <th key={header} className={`px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${header === 'Amount' ? 'text-right' : ''}`}>{header}</th>
                  ))}
              </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
              <tr className="hover:bg-gray-50">
                  <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">May 8, 2025</td>
                  <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">Design Project</td>
                  <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-500">Consulting</td>
                  <td className="px-3 py-4 whitespace-nowrap text-sm font-medium text-green-600 text-right">+$120.00</td>
                  <td className="px-3 py-4 whitespace-nowrap text-sm text-green-600">Income</td>
              </tr>
              {/* Add more transaction rows here */}
          </tbody>
      </table>
  </div>
);

// =================================================================
// 3. Main Dashboard Component
// =================================================================

const Dashboard = () => {
  // State to manage the visibility of the modals
  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);

  return (
    <div className="flex bg-gray-50 min-h-screen">
      
      {/* Sidebar */}
      <Sidebar activeSection="Dashboard" />
      
      {/* Main Content */}
      <main className="flex-1 ml-64 p-8">
        
        {/* Header with action buttons */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Dashboard</h2>
          <div className="flex space-x-3">
            <button
              onClick={() => setIncomeModalOpen(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
            >
              Record Income
            </button>
            <button
              onClick={() => setExpenseModalOpen(true)}
              className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
            >
              Record Expense
            </button>
          </div>
        </div>

        {/* Key Metrics Row */}
        <div className="flex gap-6 mb-8 flex-wrap">
          <MetricCard title="Monthly Income" value="$420.00" subText="↑ 12% from last month" icon="↑" color="green" />
          <MetricCard title="Monthly Expenses" value="$0.00" subText="↓ 0% from last month" icon="↓" color="red" />
          <MetricCard title="Estimated Tax Due" value="$0.00" subText="No upcoming taxes" icon="ⓘ" color="gray" />
          <MetricCard title="Savings Rate" value="100.0%" subText="↑ 3.2% from your goal" icon="⟳" color="green" />
        </div>

        {/* Charts Row */}
        <div className="flex gap-6">
          <IncomeVsExpensesChart />
          <ExpenseBreakdown />
        </div>

        
      </main>

      
    </div>
  );
};

export default Dashboard;

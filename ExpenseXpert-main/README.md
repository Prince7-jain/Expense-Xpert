# 💰 ExpenseXpert

A modern personal finance management application built with React, TypeScript, and Supabase. Track your income, expenses, set budget goals, and take control of your finances.

![React](https://img.shields.io/badge/React-18.3-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue)
![Vite](https://img.shields.io/badge/Vite-7.2-purple)
![Supabase](https://img.shields.io/badge/Supabase-Backend-green)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-cyan)

## ✨ Features

- 🔐 **Authentication** - Email/Password and Google OAuth sign-in
- 💳 **Transaction Management** - Track income and expenses with categories
- 💰 **Payment Modes** - Cash, UPI, Bank Transfer, Card tracking
- 📊 **Budget Goals** - Set spending limits and track progress
- 📈 **Analytics Dashboard** - Visual charts and spending insights
- 📥 **Export Data** - Download CSV/JSON or backup to Google Drive
- 🌙 **Dark Mode** - Beautiful light and dark themes
- 📱 **Responsive** - Works on desktop and mobile

---

## 🛠 Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: TailwindCSS, Radix UI components
- **Backend**: Supabase (PostgreSQL, Auth, Row Level Security)
- **Charts**: Recharts
- **State**: React Context API, TanStack Query

---

## 📋 Prerequisites

Before you begin, ensure you have:

- [Node.js](https://nodejs.org/) (v18 or higher)
- [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)
- A [Supabase](https://supabase.com/) account (free tier works!)
- A [Google Cloud Console](https://console.cloud.google.com/) account (for Google OAuth)

---

## 🚀 Installation

### 1. Clone the repository

```bash
git clone https://github.com/yourusername/ExpenseXpert.git
cd ExpenseXpert
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

```bash
# Copy the example env file
cp .env.example .env
```

Edit `.env` with your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key-here
```

---

## 🗄️ Supabase Setup

### Step 1: Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in
2. Click **"New Project"**
3. Enter project name, database password, and region
4. Wait for the project to be created

### Step 2: Get Your API Credentials

1. Go to **Settings** → **API**
2. Copy the **Project URL** → paste as `VITE_SUPABASE_URL`
3. Copy the **anon public** key → paste as `VITE_SUPABASE_ANON_KEY`

### Step 3: Create Database Tables

Go to **SQL Editor** in your Supabase dashboard and run this SQL:

```sql
-- =====================================================
-- ExpenseXpert Database Setup Script
-- =====================================================

-- 1. Create profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT,
  email TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Create transactions table
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  amount DECIMAL(12,2) NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Create budget_goals table
CREATE TABLE IF NOT EXISTS public.budget_goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  category TEXT NOT NULL,
  target_amount DECIMAL(12,2) NOT NULL,
  period TEXT NOT NULL DEFAULT 'monthly',
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- Enable Row Level Security (RLS)
-- =====================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_goals ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = user_id);

-- Transactions policies
CREATE POLICY "Users can view own transactions" ON public.transactions
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own transactions" ON public.transactions
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own transactions" ON public.transactions
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own transactions" ON public.transactions
  FOR DELETE USING (auth.uid() = user_id);

-- Budget goals policies
CREATE POLICY "Users can view own budget goals" ON public.budget_goals
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own budget goals" ON public.budget_goals
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own budget goals" ON public.budget_goals
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own budget goals" ON public.budget_goals
  FOR DELETE USING (auth.uid() = user_id);

-- =====================================================
-- Auto-create profile on signup
-- =====================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, email, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.email,
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

### Step 4: Configure Authentication URLs

1. Go to **Authentication** → **URL Configuration**
2. Set **Site URL**: `http://localhost:8080`
3. Add to **Redirect URLs**: `http://localhost:8080`

---

## 🔐 Google OAuth Setup

### Step 1: Create Google OAuth Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Go to **APIs & Services** → **Credentials**
4. Click **Create Credentials** → **OAuth client ID**
5. Select **Web application**
6. Add **Authorized JavaScript origins**:
   - `http://localhost:8080`
7. Add **Authorized redirect URIs**:
   - `https://YOUR_PROJECT_ID.supabase.co/auth/v1/callback`
   
   (Replace `YOUR_PROJECT_ID` with your actual Supabase project ID)

8. Click **Create** and copy the **Client ID** and **Client Secret**

### Step 2: Enable Google Provider in Supabase

1. Go to **Authentication** → **Providers**
2. Find **Google** and toggle it ON
3. Paste your **Client ID** and **Client Secret**
4. Click **Save**

---

## 🏃 Running the App

### Development

```bash
npm run dev
```

The app will start at `http://localhost:8080`

### Production Build

```bash
npm run build
npm run preview
```

---

## 📁 Project Structure

```
ExpenseXpert/
├── src/
│   ├── components/          # React components
│   │   ├── ui/              # Reusable UI components
│   │   ├── AuthModal.tsx    # Login/Signup modal
│   │   ├── Dashboard.tsx    # Main dashboard
│   │   ├── Transactions.tsx # Transaction list
│   │   ├── BudgetGoals.tsx  # Budget management
│   │   └── ...
│   ├── context/             # React Context providers
│   │   ├── AuthContext.tsx  # Authentication state
│   │   ├── TransactionContext.tsx
│   │   └── CurrencyContext.tsx
│   ├── integrations/
│   │   └── supabase/        # Supabase client & types
│   ├── pages/               # Page components
│   └── App.tsx              # Main app component
├── .env.example             # Environment template
├── .gitignore
├── package.json
└── README.md
```

---

## 📜 Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |

---

## 🔒 Security Features

- **Row Level Security (RLS)** - Users can only access their own data
- **Environment Variables** - Credentials stored securely in `.env`
- **Password Validation** - Requires 8+ chars, uppercase, lowercase, digit, symbol
- **OAuth 2.0** - Secure Google authentication

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License.

---

## 🙏 Acknowledgements

- [Supabase](https://supabase.com) - Backend as a Service
- [shadcn/ui](https://ui.shadcn.com) - Beautiful UI components
- [Lucide Icons](https://lucide.dev) - Icon library
- [Recharts](https://recharts.org) - Chart library

---

Made with ❤️ by Prince Jain

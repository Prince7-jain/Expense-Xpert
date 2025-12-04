
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Target, Plus, Edit, Trash2, AlertTriangle, CheckCircle } from 'lucide-react';
import { useCurrency } from '@/context/CurrencyContext';
import { useTransactions } from '@/context/TransactionContext';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

type BudgetPeriod = 'monthly' | 'weekly' | 'yearly';

interface BudgetGoal {
  id: string;
  category: string;
  targetAmount: number;
  period: BudgetPeriod;
  description: string;
  createdAt: Date;
}

interface NewGoalForm {
  category: string;
  targetAmount: number;
  period: BudgetPeriod;
  description: string;
}

export const BudgetGoals = () => {
  const [goals, setGoals] = useState<BudgetGoal[]>([]);
  const [showNewGoal, setShowNewGoal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<BudgetGoal | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [newGoal, setNewGoal] = useState<NewGoalForm>({
    category: '',
    targetAmount: 0,
    period: 'monthly',
    description: '',
  });

  const { formatAmount } = useCurrency();
  const { getTransactionsByCategory } = useTransactions();
  const { user } = useAuth();

  // Fetch budget goals from Supabase
  const fetchGoals = async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('budget_goals')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching budget goals:', error);
        toast.error('Failed to load budget goals');
        return;
      }

      const formattedGoals = data.map(g => ({
        id: g.id,
        category: g.category,
        targetAmount: Number(g.target_amount),
        period: g.period as BudgetPeriod,
        description: g.description || '',
        createdAt: new Date(g.created_at)
      }));

      setGoals(formattedGoals);
    } catch (error) {
      console.error('Error fetching budget goals:', error);
      toast.error('Failed to load budget goals');
    } finally {
      setIsLoading(false);
    }
  };

  // Load goals when user changes
  useEffect(() => {
    if (user) {
      fetchGoals();
    } else {
      setGoals([]);
    }
  }, [user]);

  const handleAddGoal = async () => {
    if (!user) {
      toast.error('You must be logged in to add budget goals');
      return;
    }

    if (!newGoal.category || newGoal.targetAmount <= 0) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('budget_goals')
        .insert({
          user_id: user.id,
          category: newGoal.category,
          target_amount: newGoal.targetAmount,
          period: newGoal.period,
          description: newGoal.description,
        })
        .select()
        .single();

      if (error) {
        console.error('Error adding budget goal:', error);
        toast.error('Failed to add budget goal');
        return;
      }

      const goal: BudgetGoal = {
        id: data.id,
        category: data.category,
        targetAmount: Number(data.target_amount),
        period: data.period as BudgetPeriod,
        description: data.description || '',
        createdAt: new Date(data.created_at),
      };

      setGoals(prev => [goal, ...prev]);
      setNewGoal({ category: '', targetAmount: 0, period: 'monthly', description: '' });
      setShowNewGoal(false);
      toast.success('Budget goal added successfully!');
    } catch (error) {
      console.error('Error adding budget goal:', error);
      toast.error('Failed to add budget goal');
    }
  };

  const handleEditGoal = (goal: BudgetGoal) => {
    setEditingGoal(goal);
    setNewGoal({
      category: goal.category,
      targetAmount: goal.targetAmount,
      period: goal.period,
      description: goal.description,
    });
    setShowNewGoal(true);
  };

  const handleUpdateGoal = async () => {
    if (!editingGoal || !user) return;

    try {
      const { error } = await supabase
        .from('budget_goals')
        .update({
          category: newGoal.category,
          target_amount: newGoal.targetAmount,
          period: newGoal.period,
          description: newGoal.description,
          updated_at: new Date().toISOString(),
        })
        .eq('id', editingGoal.id)
        .eq('user_id', user.id);

      if (error) {
        console.error('Error updating budget goal:', error);
        toast.error('Failed to update budget goal');
        return;
      }

      setGoals(prev => prev.map(g =>
        g.id === editingGoal.id
          ? { ...g, ...newGoal }
          : g
      ));

      setEditingGoal(null);
      setNewGoal({ category: '', targetAmount: 0, period: 'monthly', description: '' });
      setShowNewGoal(false);
      toast.success('Budget goal updated successfully!');
    } catch (error) {
      console.error('Error updating budget goal:', error);
      toast.error('Failed to update budget goal');
    }
  };

  const handleDeleteGoal = async (id: string) => {
    if (!user) {
      toast.error('You must be logged in to delete budget goals');
      return;
    }

    if (confirm('Are you sure you want to delete this budget goal?')) {
      try {
        const { error } = await supabase
          .from('budget_goals')
          .delete()
          .eq('id', id)
          .eq('user_id', user.id);

        if (error) {
          console.error('Error deleting budget goal:', error);
          toast.error('Failed to delete budget goal');
          return;
        }

        setGoals(prev => prev.filter(g => g.id !== id));
        toast.success('Budget goal deleted successfully!');
      } catch (error) {
        console.error('Error deleting budget goal:', error);
        toast.error('Failed to delete budget goal');
      }
    }
  };

  const getSpentAmount = (category: string) => {
    const categoryData = getTransactionsByCategory();
    return categoryData[category] || 0;
  };

  const getProgressPercentage = (spent: number, target: number) => {
    return Math.min((spent / target) * 100, 100);
  };

  const getGoalStatus = (spent: number, target: number) => {
    const percentage = (spent / target) * 100;
    if (percentage >= 100) return 'exceeded';
    if (percentage >= 80) return 'warning';
    return 'good';
  };

  const commonCategories = [
    'Food & Dining', 'Transportation', 'Shopping', 'Entertainment',
    'Bills & Utilities', 'Healthcare', 'Travel', 'Education', 'Others'
  ];

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">Loading budget goals...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Target className="w-5 h-5" />
            <span>Budget Goals</span>
          </div>
          <Dialog open={showNewGoal} onOpenChange={setShowNewGoal}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="w-4 h-4 mr-2" />
                Add Goal
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingGoal ? 'Edit Budget Goal' : 'Add New Budget Goal'}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={newGoal.category}
                    onValueChange={(value) => setNewGoal(prev => ({ ...prev, category: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {commonCategories.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="targetAmount">Target Amount</Label>
                  <Input
                    id="targetAmount"
                    type="number"
                    value={newGoal.targetAmount || ''}
                    onChange={(e) => setNewGoal(prev => ({ ...prev, targetAmount: parseFloat(e.target.value) || 0 }))}
                    placeholder="Enter target amount"
                  />
                </div>

                <div>
                  <Label htmlFor="period">Period</Label>
                  <Select
                    value={newGoal.period}
                    onValueChange={(value: BudgetPeriod) =>
                      setNewGoal(prev => ({ ...prev, period: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="yearly">Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Input
                    id="description"
                    value={newGoal.description}
                    onChange={(e) => setNewGoal(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Goal description"
                  />
                </div>

                <div className="flex space-x-2">
                  <Button
                    onClick={editingGoal ? handleUpdateGoal : handleAddGoal}
                    className="flex-1"
                  >
                    {editingGoal ? 'Update Goal' : 'Add Goal'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowNewGoal(false);
                      setEditingGoal(null);
                      setNewGoal({ category: '', targetAmount: 0, period: 'monthly', description: '' });
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {goals.length === 0 ? (
          <div className="text-center py-8 text-slate-500 dark:text-slate-400">
            <Target className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No budget goals set yet. Create your first goal to start tracking!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {goals.map((goal) => {
              const spentAmount = getSpentAmount(goal.category);
              const progress = getProgressPercentage(spentAmount, goal.targetAmount);
              const status = getGoalStatus(spentAmount, goal.targetAmount);

              return (
                <div key={goal.id} className="p-4 border rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-slate-900 dark:text-slate-100">
                        {goal.category}
                      </h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {goal.description && `${goal.description} • `}
                        {goal.period.charAt(0).toUpperCase() + goal.period.slice(1)} goal
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant={status === 'good' ? 'default' : status === 'warning' ? 'secondary' : 'destructive'}>
                        {status === 'good' && <CheckCircle className="w-3 h-3 mr-1" />}
                        {status === 'warning' && <AlertTriangle className="w-3 h-3 mr-1" />}
                        {status === 'exceeded' && <AlertTriangle className="w-3 h-3 mr-1" />}
                        {status === 'good' ? 'On Track' : status === 'warning' ? 'Warning' : 'Exceeded'}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditGoal(goal)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteGoal(goal.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Spent: {formatAmount(spentAmount)}</span>
                      <span>Target: {formatAmount(goal.targetAmount)}</span>
                    </div>
                    {/* Custom progress bar for dark mode visibility */}
                    <div className={`h-3 w-full rounded-full overflow-hidden ${status === 'exceeded'
                        ? 'bg-red-200 dark:bg-red-950'
                        : status === 'warning'
                          ? 'bg-yellow-200 dark:bg-yellow-950'
                          : 'bg-green-200 dark:bg-green-950'
                      }`}>
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${status === 'exceeded'
                            ? 'bg-red-500 dark:bg-red-400'
                            : status === 'warning'
                              ? 'bg-yellow-500 dark:bg-yellow-400'
                              : 'bg-green-500 dark:bg-green-400'
                          }`}
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>{progress.toFixed(1)}% of target</span>
                      <span>
                        {spentAmount >= goal.targetAmount
                          ? `Over by ${formatAmount(spentAmount - goal.targetAmount)}`
                          : `${formatAmount(goal.targetAmount - spentAmount)} remaining`
                        }
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

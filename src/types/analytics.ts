export interface BranchPerformance {
  branchId: string;
  name: string;
  city: string;
  testsConducted: number;
  sampleCollections: number;
  revenue: number;
  expenses: number;
  avgTatHours: number;
  rejectionRate: number;
  activeDoctors: number;
  activeTechnicians: number;
}

export interface TestAnalyticsItem {
  testName: string;
  category: string;
  count: number;
  revenue: number;
  avgTatHours: number;
  abnormalRate: number;
}

export interface RevenuePoint {
  label: string;
  date: string;
  revenue: number;
  expenses: number;
  profit: number;
  tests: number;
}

export interface RejectionReason {
  reason: string;
  count: number;
  percentage: number;
  color: string;
}

export interface SampleRejectionStats {
  totalSamples: number;
  rejectedSamples: number;
  rejectionRate: number;
  reasons: RejectionReason[];
}

export interface CriticalAlert {
  id: string;
  reportId: string;
  patientId: string;
  patientName: string;
  testName: string;
  parameter: string;
  value: string;
  normalRange: string;
  severity: "critical" | "high" | "low";
  branch: string;
  doctor: string;
  notified: boolean;
  timestamp: string;
}

export interface RecentActivity {
  id: string;
  type: "registration" | "collection" | "report" | "approval" | "delivery" | "payment" | "alert";
  title: string;
  description: string;
  actor: string;
  branch: string;
  time: string;
}

export interface DashboardAnalyticsResponse {
  range: {
    from: string;
    to: string;
    branch: string;
    days: number;
  };
  source: "live" | "hybrid";
  kpis: {
    totalPatients: number;
    totalTestsConducted: number;
    todaysRegistrations: number;
    todaysSampleCollections: number;
    pendingSamples: number;
    testsInProgress: number;
    reportsPending: number;
    reportsCompleted: number;
    reportsApproved: number;
    reportsDelivered: number;
    todaysRevenue: number;
    monthlyRevenue: number;
    outstandingPayments: number;
    outstandingInvoices: number;
    totalExpenses: number;
    activeDoctors: number;
    activeTechnicians: number;
  };
  paymentBreakdown: {
    method: string;
    amount: number;
    share: number;
  }[];
  branchPerformance: BranchPerformance[];
  testAnalytics: TestAnalyticsItem[];
  revenueSeries: RevenuePoint[];
  sampleRejections: SampleRejectionStats;
  criticalAlerts: CriticalAlert[];
  recentActivities: RecentActivity[];
}

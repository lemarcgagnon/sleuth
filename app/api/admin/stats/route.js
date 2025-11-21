// app/api/admin/stats/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import Conversation from "@/models/Conversation";
import {
  requireManager,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";

// GET /api/admin/stats - Get dashboard statistics (Admin and Manager)
// GET /api/admin/stats - Get dashboard statistics (Admin and Manager)
export async function GET(request) {
  try {
    const user = await requireManager(request);

    await connectToDatabase();

    // Get user statistics
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ status: "active" });
    const adminUsers = await User.countDocuments({ role: "admin" });
    const newUsersThisMonth = await User.countDocuments({
      createdAt: {
        $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      },
    });

    // Get conversation statistics
    const totalConversations = await Conversation.countDocuments();
    const conversationsThisMonth = await Conversation.countDocuments({
      createdAt: {
        $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      },
    });

    // Get message statistics by aggregating messages from all conversations
    const messageStats = await Conversation.aggregate([
      { $unwind: "$messages" },
      {
        $group: {
          _id: null,
          totalMessages: { $sum: 1 },
          userMessages: {
            $sum: { $cond: [{ $eq: ["$messages.role", "user"] }, 1, 0] },
          },
          assistantMessages: {
            $sum: { $cond: [{ $eq: ["$messages.role", "assistant"] }, 1, 0] },
          },
        },
      },
    ]);

    const messageData = messageStats[0] || {
      totalMessages: 0,
      userMessages: 0,
      assistantMessages: 0,
    };

    // Get messages this month
    const messagesThisMonth = await Conversation.aggregate([
      { $unwind: "$messages" },
      {
        $match: {
          "messages.createdAt": {
            $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
      },
      { $count: "count" },
    ]);

    // Get top active users
    const topUsers = await User.find({ status: "active" })
      .sort({ totalMessages: -1 })
      .limit(5)
      .select("name email totalMessages totalConversations")
      .lean();

    // Get recent activity
    const recentConversations = await Conversation.find()
      .sort({ lastMessageAt: -1 })
      .limit(10)
      .populate("userId", "name email")
      .select("name lastMessageAt userId")
      .lean();

    // Admin-specific stats
    let companyStats = null;
    let usersByCompany = null;

    if (user.role === "admin") {
      // Import Company model dynamically to avoid circular dependencies if any
      const { default: Company } = await import("@/models/Company");

      const totalCompanies = await Company.countDocuments();
      const activeCompanies = await Company.countDocuments({ status: "active" });
      const newCompaniesThisMonth = await Company.countDocuments({
        createdAt: {
          $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        },
      });

      companyStats = {
        total: totalCompanies,
        active: activeCompanies,
        newThisMonth: newCompaniesThisMonth,
      };

      // Get users distribution by company
      // Note: This assumes users have a companyId field. 
      // If not populated for some reason, they will be grouped under null.
      usersByCompany = await User.aggregate([
        {
          $group: {
            _id: "$companyId",
            count: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: "companies",
            localField: "_id",
            foreignField: "_id",
            as: "company",
          },
        },
        {
          $unwind: {
            path: "$company",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            name: { $ifNull: ["$company.name", "No Company"] },
            count: 1,
          },
        },
        { $sort: { count: -1 } },
        { $limit: 5 }, // Top 5 companies by user count
      ]);
    }

    return NextResponse.json({
      users: {
        total: totalUsers,
        active: activeUsers,
        admins: adminUsers,
        newThisMonth: newUsersThisMonth,
      },
      conversations: {
        total: totalConversations,
        thisMonth: conversationsThisMonth,
      },
      messages: {
        total: messageData.totalMessages,
        userMessages: messageData.userMessages,
        assistantMessages: messageData.assistantMessages,
        thisMonth: messagesThisMonth[0]?.count || 0,
      },
      topUsers,
      recentActivity: recentConversations,
      // Admin specific
      companies: companyStats,
      usersByCompany,
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/admin/stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch statistics" },
      { status: 500 }
    );
  }
}

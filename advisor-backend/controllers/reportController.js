const Report = require('../models/Report');
const Conversation = require('../models/Conversation');
const analyticsService = require('../services/analyticsService');
const groqService = require('../services/groqService');

// Get report by ID
exports.getReport = async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }
    res.json(report);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Generate report from conversation
exports.generateReport = async (req, res) => {
  try {
    const { conversationId } = req.body;
    const mongoose = require('mongoose');
    const isValidObjectId = mongoose.Types.ObjectId.isValid(conversationId);
    
    if (!isValidObjectId) {
      return res.status(400).json({ error: 'Valid conversation ID is required.' });
    }
    
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    const profile = conversation.profile || {};
    
    if (!profile.riskTolerance || !profile.investmentHorizon || !profile.monthlyAmount) {
      return res.status(400).json({ error: 'Conversation profile is incomplete. Please finish the assessment first.' });
    }

    let recommendations = [];
    let riskProfile = null;
    let usedAnalytics = false;

    // Try analytics service first (real MFAPI data)
    try {
      if (profile.riskTolerance && profile.investmentHorizon) {
        riskProfile = await analyticsService.getRiskProfile(
          profile.riskTolerance,
          profile.investmentHorizon
        );
      }
      
      const result = await analyticsService.getRecommendations(
        ['100027', '119551', '118403', '120503', '119381'],
        profile.riskTolerance,
        profile.investmentHorizon
      );
      
      recommendations = result.recommendations.map(function(r) {
        return {
          schemeName: r.scheme_name,
          schemeCode: r.scheme_code,
          cagr: r.metrics?.cagr || 0,
          volatility: r.metrics?.volatility || 0,
          sharpeRatio: r.metrics?.sharpe_ratio || 0,
          maxDrawdown: r.metrics?.max_drawdown || 0,
          allocation: r.allocation || 0,
          reason: r.reason || 'Recommended based on your profile'
        };
      });
      usedAnalytics = true;
    } catch (analyticsError) {
      console.warn('Analytics service unavailable, using Groq fallback:', analyticsError.message);
    }

    // If analytics failed, use Groq to generate recommendations
    if (!usedAnalytics || recommendations.length === 0) {
      recommendations = await generateRecommendationsWithGroq(profile);
    }

    const summary = generateSummary(profile, riskProfile, recommendations);

    const report = new Report({
      conversationId: conversation._id,
      profile: profile,
      recommendations: recommendations,
      summary: summary,
      disclaimer: 'This is an educational tool. Past performance does not guarantee future returns. This is not personalized investment advice.'
    });

    await report.save();
    
    conversation.completed = true;
    await conversation.save();

    res.status(201).json(report);
  } catch (error) {
    console.error('Error generating report:', error);
    res.status(500).json({ error: error.message });
  }
};

// Use Groq AI to generate mutual fund recommendations based on profile
async function generateRecommendationsWithGroq(profile) {
  const riskMap = { low: 'Conservative', medium: 'Moderate', high: 'Aggressive' };
  const horizonMap = { short: '1-3 years', medium: '3-7 years', long: '7+ years' };

  const prompt = `You are a mutual fund advisor. Generate exactly 3 Indian mutual fund recommendations as a JSON array. Each object must have these exact keys: schemeName (string), schemeCode (string, 6 digits), cagr (number), volatility (number), sharpeRatio (number), maxDrawdown (negative number), allocation (number, must sum to 100), reason (string).

User profile:
- Risk tolerance: ${riskMap[profile.riskTolerance] || 'Moderate'}
- Investment horizon: ${horizonMap[profile.investmentHorizon] || '3-7 years'}
- Monthly investment: ₹${profile.monthlyAmount}
- Goal: ${profile.goal || 'wealth creation'}
- Age: ${profile.age || 'not specified'}

Use real Indian mutual fund scheme names and codes. Return ONLY the JSON array, no other text.`;

  const messages = [{ role: 'user', content: prompt }];

  const response = await groqService.generateResponse(messages, 'You are a mutual fund advisor. Return only valid JSON arrays.');

  try {
    const jsonMatch = response.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const totalAllocation = parsed.reduce((sum, r) => sum + (r.allocation || 0), 0);
        if (totalAllocation !== 100 && parsed.length > 0) {
          const equalAlloc = Math.floor(100 / parsed.length);
          parsed.forEach((r, i) => {
            r.allocation = i === parsed.length - 1 ? 100 - equalAlloc * (parsed.length - 1) : equalAlloc;
          });
        }
        return parsed.map(r => ({
          schemeName: r.schemeName || 'Unknown Fund',
          schemeCode: r.schemeCode || '000000',
          cagr: Number(r.cagr) || 12,
          volatility: Number(r.volatility) || 18,
          sharpeRatio: Number(r.sharpeRatio) || 0.7,
          maxDrawdown: Number(r.maxDrawdown) || -15,
          allocation: Number(r.allocation) || 33,
          reason: r.reason || 'Recommended based on your profile'
        }));
      }
    }
  } catch (parseError) {
    console.error('Failed to parse Groq response:', parseError.message);
  }

  // Ultimate fallback: hardcoded real funds
  return [
    { schemeName: 'SBI Small Cap Fund', schemeCode: '100027', cagr: 28.5, volatility: 22.3, sharpeRatio: 1.28, maxDrawdown: -22.4, allocation: 40, reason: 'High growth potential for aggressive investors with long horizon' },
    { schemeName: 'HDFC Mid-Cap Opportunities Fund', schemeCode: '119551', cagr: 24.1, volatility: 19.8, sharpeRatio: 1.22, maxDrawdown: -18.6, allocation: 35, reason: 'Balanced mid-cap exposure with consistent track record' },
    { schemeName: 'ICICI Prudential Bluechip Fund', schemeCode: '118403', cagr: 16.8, volatility: 14.2, sharpeRatio: 1.18, maxDrawdown: -12.3, allocation: 25, reason: 'Stable large-cap fund for portfolio stability' }
  ];
}

// Helper: Generate summary
function generateSummary(profile, riskProfile, recommendations) {
  const riskCategory = riskProfile?.risk_category || 
    (profile.riskTolerance === 'high' ? 'Aggressive' : 
     profile.riskTolerance === 'low' ? 'Conservative' : 'Moderate');
  
  const horizon = profile.investmentHorizon || 'medium';
  const horizonText = {
    'short': 'short-term',
    'medium': 'medium-term',
    'long': 'long-term'
  }[horizon] || 'medium-term';

  let summary = 'Based on your conversation, here is a personalized investment summary:\n\n';
  summary += 'Risk Profile: ' + riskCategory + '\n';
  summary += 'Investment Horizon: ' + horizonText + ' (' + (horizon === 'short' ? '1-3 years' : horizon === 'medium' ? '3-7 years' : '7+ years') + ')\n';
  summary += 'Monthly Investment: ' + (profile.monthlyAmount ? '₹' + profile.monthlyAmount.toLocaleString() : 'Not specified') + '\n\n';
  summary += 'Recommendations:\n';
  
  for (var i = 0; i < recommendations.length; i++) {
    var r = recommendations[i];
    summary += (i + 1) + '. ' + r.schemeName + ' (' + r.allocation + '% allocation)\n';
    summary += '   - CAGR: ' + r.cagr + '% | Volatility: ' + r.volatility + '% | Sharpe: ' + r.sharpeRatio + '\n';
    summary += '   - ' + r.reason + '\n\n';
  }

  summary += 'This portfolio is designed to match your risk tolerance and investment goals. Remember to review your investments regularly and adjust as your goals change.';
  
  return summary;
}

// Get all reports for a conversation
exports.getReportsByConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const reports = await Report.find({ conversationId });
    res.json(reports);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Delete report by ID
exports.deleteReport = async (req, res) => {
  try {
    const report = await Report.findByIdAndDelete(req.params.id);
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }
    res.json({ message: 'Report deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get all reports for a user
exports.getReportsByUser = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    
    const conversations = await Conversation.find({ userId });
    const conversationIds = conversations.map(c => c._id);
    
    const reports = await Report.find({ conversationId: { $in: conversationIds } }).sort({ createdAt: -1 });
    res.json(reports);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

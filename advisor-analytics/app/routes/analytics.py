from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any
from app.services.fundService import FundService
from app.services.analyticsService import AnalyticsService

router = APIRouter()
fund_service = FundService()
analytics_service = AnalyticsService()

class PortfolioRequest(BaseModel):
    schemes: List[str]
    risk_tolerance: str
    investment_horizon: str

@router.post("/recommend")
async def get_recommendations(request: PortfolioRequest):
    try:
        recommendations = []
        
        for scheme_code in request.schemes[:3]:
            fund_data = fund_service.get_fund_metrics(scheme_code)
            metrics = analytics_service.analyze_fund(
                scheme_code,
                fund_data['data']
            )
            
            recommendations.append({
                "scheme_code": scheme_code,
                "scheme_name": fund_data['scheme_name'],
                "metrics": metrics,
                "allocation": 100 // len(request.schemes[:3])
            })
        
        if not recommendations:
            raise HTTPException(status_code=503, detail="No fund data could be retrieved from MFAPI. Please try again later.")
        
        return {
            "profile": {
                "risk_tolerance": request.risk_tolerance,
                "investment_horizon": request.investment_horizon
            },
            "recommendations": recommendations,
            "summary": "Based on your risk profile, here are recommended funds for your portfolio."
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

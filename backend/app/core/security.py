"""
core/security.py
Clerk JWT verification for protected routes.
Verifies the Authorization: Bearer <token> header against Clerk's JWKS.
"""
import logging
import time
from typing import Optional
import httpx
from fastapi import HTTPException, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

logger   = logging.getLogger(__name__)
bearer   = HTTPBearer(auto_error=False)

# Clerk JWKS URL — tokens are verified against this
CLERK_JWKS_URL = "https://api.clerk.dev/v1/jwks"
_jwks_cache: dict = {"data": None, "fetched_at": 0.0}
_JWKS_TTL_SECONDS = 3600


async def _get_jwks() -> dict:
    now = time.time()
    if _jwks_cache["data"] and (now - _jwks_cache["fetched_at"]) < _JWKS_TTL_SECONDS:
        return _jwks_cache["data"]
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(CLERK_JWKS_URL)
        resp.raise_for_status()
        jwks = resp.json()
    _jwks_cache["data"] = jwks
    _jwks_cache["fetched_at"] = now
    return jwks


async def get_current_user_id(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(bearer),
) -> Optional[str]:
    """
    Returns the Clerk user_id from a valid JWT, or None for unauthenticated requests.
    Raises 401 only when called from a protected route via require_user().
    """
    if not credentials:
        return None
    try:
        from jose import jwt
        jwks = await _get_jwks()
        payload = jwt.decode(
            credentials.credentials,
            jwks,
            algorithms=["RS256"],
            options={"verify_aud": False},
        )
        return payload.get("sub")
    except Exception as e:
        logger.warning(f"JWT verification failed: {e}")
        return None


async def require_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(bearer),
) -> str:
    """Use as FastAPI dependency on protected routes."""
    user_id = await get_current_user_id(credentials)
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )
    return user_id
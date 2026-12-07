import hmac
import threading
import time
from collections import defaultdict, deque
from functools import lru_cache
from datetime import datetime, timedelta, timezone
from typing import Optional

import bcrypt
import jwt
from fastapi import Depends, Header, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.database import get_db
from app.models.users import User

# OAuth2 scheme for extracting Bearer tokens
oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_STR}/auth/login")


# bcrypt cannot hash anything longer than this.
MAX_PASSWORD_BYTES = 72


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password using bcrypt."""
    salt = bcrypt.gensalt()
    hashed_bytes = bcrypt.hashpw(plain_password.encode('utf-8'), salt)
    return hashed_bytes.decode('utf-8')


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plaintext password against a bcrypt hash."""
    password = plain_password.encode('utf-8')
    if len(password) > MAX_PASSWORD_BYTES:
        return False
    return bcrypt.checkpw(password, hashed_password.encode('utf-8'))


@lru_cache(maxsize=1)
def _dummy_hash() -> str:
    return hash_password("dummy-password-for-timing")


def burn_password_check() -> None:
    """Spend the same time as a real check, so unknown emails cannot be detected by timing."""
    verify_password("dummy-password-for-timing-x", _dummy_hash())


class LoginRateLimiter:
    """Counts failed logins per key in a sliding window.

    State is kept in memory, so it is per process and resets on restart.
    """

    SWEEP_THRESHOLD = 10_000

    def __init__(self):
        self._failures = defaultdict(deque)
        self._lock = threading.Lock()

    def _prune(self, key, now):
        window_start = now - settings.LOGIN_WINDOW_SECONDS
        failures = self._failures[key]
        while failures and failures[0] <= window_start:
            failures.popleft()
        return failures

    def retry_after(self, key) -> int:
        """Seconds until the key may try again, or 0 if it is not blocked."""
        now = time.monotonic()
        with self._lock:
            failures = self._prune(key, now)
            if len(failures) < settings.LOGIN_MAX_FAILURES:
                return 0
            return max(1, int(failures[0] + settings.LOGIN_WINDOW_SECONDS - now) + 1)

    def record_failure(self, key) -> None:
        now = time.monotonic()
        with self._lock:
            self._failures[key].append(now)
            # Forget expired keys, so failures for many different emails
            # cannot grow memory without limit.
            if len(self._failures) > self.SWEEP_THRESHOLD:
                for stale in [k for k in self._failures if not self._prune(k, now)]:
                    del self._failures[stale]

    def reset(self, key=None) -> None:
        with self._lock:
            if key is None:
                self._failures.clear()
            else:
                self._failures.pop(key, None)


login_limiter = LoginRateLimiter()


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Create a JWT access token with an expiration time."""
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    """
    FastAPI dependency that decodes a JWT token from the Authorization header
    and returns the corresponding User object from the database.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(
            token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM]
        )
        user_id = int(payload["sub"])
    except (jwt.InvalidTokenError, KeyError, TypeError, ValueError):
        raise credentials_exception

    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise credentials_exception
    return user


def require_n8n_secret(x_webhook_secret: Optional[str] = Header(default=None)) -> None:
    """Guard for endpoints that only the n8n automation is meant to call."""
    if not settings.N8N_SHARED_SECRET:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="N8N_SHARED_SECRET is not configured on the server.",
        )
    if not x_webhook_secret or not hmac.compare_digest(
        x_webhook_secret.encode("utf-8"), settings.N8N_SHARED_SECRET.encode("utf-8")
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid webhook secret",
        )

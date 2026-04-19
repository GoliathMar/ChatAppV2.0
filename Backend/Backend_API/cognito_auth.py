import os
import requests
import jwt
from jwt.algorithms import RSAAlgorithm
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
from collections import namedtuple

# Zwracany pseudo-użytkownik zawierający identyfikator sub pobrany z Cognito
CognitoUser = namedtuple('CognitoUser', ['is_authenticated', 'sub'])

class CognitoAuthentication(BaseAuthentication):
    def get_jwks(self):
        region = os.getenv("AWS_REGION", "us-east-1")
        pool_id = os.getenv("COGNITO_USER_POOL_ID", "")
        if not pool_id:
            raise AuthenticationFailed("COGNITO_USER_POOL_ID is not configured in backend.")
        
        jwks_url = f"https://cognito-idp.{region}.amazonaws.com/{pool_id}/.well-known/jwks.json"
        
        response = requests.get(jwks_url)
        if response.status_code == 200:
            return response.json()
        raise AuthenticationFailed("Failed to fetch JWKS from Cognito.")

    def authenticate(self, request):
        auth_header = request.headers.get('Authorization')
        if not auth_header:
            return None

        parts = auth_header.split()
        if len(parts) != 2 or parts[0].lower() != 'bearer':
            raise AuthenticationFailed("Invalid Authorization header format. Expected 'Bearer <token>'.")

        token = parts[1]

        try:
            unverified_header = jwt.get_unverified_header(token)
            kid = unverified_header.get('kid')
            if not kid:
                raise AuthenticationFailed("Invalid token header. No 'kid' found.")

            jwks = self.get_jwks()
            key_data = next((key for key in jwks.get("keys", []) if key["kid"] == kid), None)
            if not key_data:
                raise AuthenticationFailed("Public key not found in JWKS.")
            
            public_key = RSAAlgorithm.from_jwk(key_data)
            client_id = os.getenv("COGNITO_APP_CLIENT_ID", "")
            
            payload = jwt.decode(
                token,
                key=public_key,
                algorithms=["RS256"],
                audience=client_id if client_id else None,
                options={"verify_aud": True} if client_id else {"verify_aud": False}
            )

            user = CognitoUser(is_authenticated=True, sub=payload.get('sub'))
            return (user, token)

        except jwt.ExpiredSignatureError:
            raise AuthenticationFailed("Token is expired.")
        except jwt.DecodeError:
            raise AuthenticationFailed("Token decode error.")
        except Exception as e:
            raise AuthenticationFailed(f"Authentication failed: {str(e)}")

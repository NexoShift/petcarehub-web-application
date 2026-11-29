import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { MessageResponse } from '../../shared/domain/message-response';
import { AuthenticatedUserResponse } from './resources/authenticated-user.response';
import { PasswordRecoveryRequest } from './resources/password-recovery.request';
import { PasswordResetRequest } from './resources/password-reset.request';
import { SignInRequest } from './resources/sign-in.request';
import { SignUpRequest } from './resources/sign-up.request';
import { UserResponse } from './resources/user.response';
import { CreateMemberUserRequest } from './resources/create-member-user.request';
import type { GoogleSignInRequest } from './resources/google-sign-in.request';
import { ChangePasswordRequest } from './resources/change-password.request';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class IamApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl;

  signIn(body: SignInRequest) {
    return this.http.post<AuthenticatedUserResponse>(
      `${this.baseUrl}/authentication/sign-in`,
      body,
    );
  }

  /** 200 si el correo ya tenía cuenta; 201 si la crea (por eso se observa la respuesta). */
  googleSignIn(body: GoogleSignInRequest) {
    return this.http.post<AuthenticatedUserResponse>(
      `${this.baseUrl}/authentication/google-sign-in`,
      body,
      { observe: 'response' },
    );
  }

  signUp(body: SignUpRequest) {
    return this.http.post<UserResponse>(`${this.baseUrl}/authentication/sign-up`, body);
  }

  me() {
    return this.http.get<UserResponse>(`${this.baseUrl}/users/me`);
  }

  requestPasswordRecovery(body: PasswordRecoveryRequest) {
    return this.http.post<MessageResponse>(
      `${this.baseUrl}/authentication/password-recovery`,
      body,
    );
  }

  resetPassword(body: PasswordResetRequest) {
    return this.http.post<MessageResponse>(`${this.baseUrl}/authentication/password-reset`, body);
  }

  changePassword(userId: number, body: ChangePasswordRequest) {
    return this.http.put<MessageResponse>(`${this.baseUrl}/users/${userId}/password`, body);
  }

  createMember(accountId: number, request: CreateMemberUserRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>(`${this.baseUrl}/accounts/${accountId}/users`, request);
  }

  /**
   * Retrieves the users belonging to an IAM account.
   *
   * @param accountId the IAM account identifier.
   * @returns The account user resources.
   */
  getAccountUsers(accountId: number): Observable<UserResponse[]> {
    return this.http.get<UserResponse[]>(`${this.baseUrl}/accounts/${accountId}/users`);
  }

  /**
   * Activates a member of the clinic account (only the holder). With API 2.1.0 it needs a free
   * veterinarian seat in the plan (409 when the plan is full).
   */
  activateUser(userId: number): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.baseUrl}/users/${userId}/activate`, {});
  }

  /**
   * Deactivates a member of the clinic account (only the holder). The member can no longer sign
   * in and frees a veterinarian seat of the plan.
   */
  deactivateUser(userId: number): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.baseUrl}/users/${userId}/deactivate`, {});
  }

}

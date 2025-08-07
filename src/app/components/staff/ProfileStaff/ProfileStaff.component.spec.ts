/* tslint:disable:no-unused-variable */
import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DebugElement } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { ProfileStaffComponent } from './ProfileStaff.component';
import { AuthService } from '../../../services/auth.service';
import { MUserData } from '../../../models/MUserData';

describe('ProfileStaffComponent', () => {
  let component: ProfileStaffComponent;
  let fixture: ComponentFixture<ProfileStaffComponent>;
  let mockAuthService: jasmine.SpyObj<AuthService>;
  let mockRouter: jasmine.SpyObj<Router>;

  const mockUserData: MUserData = {
    id: 1,
    name: 'Test Staff',
    email: 'staff@test.com',
    phone: '0123456789',
    birthday: '1990-01-01',
    role: 'staff',
    image: '/images/users/staff.jpg'
  };

  beforeEach(async(() => {
    const authServiceSpy = jasmine.createSpyObj('AuthService', [
      'getMe',
      'updateUserProfile',
      'uploadAvatar',
      'triggerUserDataChange',
      'logout'
    ]);
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    TestBed.configureTestingModule({
      imports: [ProfileStaffComponent, ReactiveFormsModule],
      providers: [
        FormBuilder,
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    })
    .compileComponents();

    mockAuthService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    mockRouter = TestBed.inject(Router) as jasmine.SpyObj<Router>;
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ProfileStaffComponent);
    component = fixture.componentInstance;
    
    // Setup default mock response
    mockAuthService.getMe.and.returnValue(of({ data: mockUserData, error: false }));
    
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load staff data on init', () => {
    expect(mockAuthService.getMe).toHaveBeenCalled();
    expect(component.getUserData).toEqual(mockUserData);
    expect(component.isLoading).toBeFalse();
  });

  it('should populate profile form with user data', () => {
    expect(component.profileForm.get('name')?.value).toBe(mockUserData.name);
    expect(component.profileForm.get('email')?.value).toBe(mockUserData.email);
    expect(component.profileForm.get('phone')?.value).toBe(mockUserData.phone);
  });

  it('should disable email field', () => {
    expect(component.profileForm.get('email')?.disabled).toBeTrue();
  });

  it('should redirect if user is not staff', () => {
    const nonStaffUser = { ...mockUserData, role: 'admin' };
    mockAuthService.getMe.and.returnValue(of({ data: nonStaffUser, error: false }));
    
    component.loadUserData();
    
    expect(component.error).toBe('Bạn không có quyền truy cập trang này');
    setTimeout(() => {
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/']);
    }, 2000);
  });

  it('should update profile successfully', () => {
    const updateResponse = { error: false, message: 'Success' };
    mockAuthService.updateUserProfile.and.returnValue(of(updateResponse));
    
    component.profileForm.patchValue({
      name: 'Updated Name',
      phone: '0987654321',
      birthday: '1991-01-01'
    });
    
    component.updateProfile();
    
    expect(mockAuthService.updateUserProfile).toHaveBeenCalledWith(
      mockUserData.id,
      {
        name: 'Updated Name',
        phone: '0987654321',
        birthday: '1991-01-01'
      }
    );
    expect(component.profileUpdateSuccess).toBe('Cập nhật thông tin thành công!');
  });

  it('should handle profile update error', () => {
    mockAuthService.updateUserProfile.and.returnValue(throwError('Error'));
    
    component.updateProfile();
    
    expect(component.error).toBe('Có lỗi xảy ra khi cập nhật thông tin');
    expect(component.isUpdatingProfile).toBeFalse();
  });

  it('should validate form fields', () => {
    component.profileForm.patchValue({
      name: '',
      phone: 'invalid',
      birthday: ''
    });
    
    expect(component.hasError(component.profileForm, 'name')).toBeTrue();
    expect(component.hasError(component.profileForm, 'phone')).toBeTrue();
    expect(component.hasError(component.profileForm, 'birthday')).toBeTrue();
  });

  it('should upload avatar successfully', () => {
    const file = new File([''], 'test.jpg', { type: 'image/jpeg' });
    const uploadResponse = { error: false, message: 'Success' };
    
    component.selectedFile = file;
    component.getUserData = mockUserData;
    
    mockAuthService.uploadAvatar.and.returnValue(of(uploadResponse));
    mockAuthService.getMe.and.returnValue(of({ data: mockUserData, error: false }));
    
    component.uploadAvatar();
    
    expect(mockAuthService.uploadAvatar).toHaveBeenCalled();
    expect(component.avatarUpdateSuccess).toBe('Cập nhật ảnh đại diện thành công!');
  });

  it('should handle file selection validation', () => {
    const invalidFile = new File([''], 'test.txt', { type: 'text/plain' });
    const event = { target: { files: [invalidFile] } };
    
    component.onFileSelected(event);
    
    expect(component.error).toBe('Chỉ được phép upload file ảnh (JPG, PNG, GIF)');
    expect(component.selectedFile).toBeNull();
  });

  it('should reset avatar upload state', () => {
    component.selectedFile = new File([''], 'test.jpg');
    component.previewUrl = 'blob:test';
    
    component.resetAvatarUpload();
    
    expect(component.selectedFile).toBeNull();
    expect(component.previewUrl).toBeNull();
  });

  it('should clear all messages', () => {
    component.error = 'Test error';
    component.profileUpdateSuccess = 'Test success';
    component.avatarUpdateSuccess = 'Avatar success';
    
    component.clearMessages();
    
    expect(component.error).toBeNull();
    expect(component.profileUpdateSuccess).toBeNull();
    expect(component.avatarUpdateSuccess).toBeNull();
  });

  it('should logout successfully', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    spyOn(window, 'alert');
    mockAuthService.logout.and.returnValue(of({}));
    mockRouter.navigate.and.returnValue(Promise.resolve(true));
    
    component.logout();
    
    expect(mockAuthService.logout).toHaveBeenCalled();
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/']);
  });
});
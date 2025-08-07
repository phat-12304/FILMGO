import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VerityotpComponent } from './verityotp.component';

describe('VerityotpComponent', () => {
  let component: VerityotpComponent;
  let fixture: ComponentFixture<VerityotpComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VerityotpComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VerityotpComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

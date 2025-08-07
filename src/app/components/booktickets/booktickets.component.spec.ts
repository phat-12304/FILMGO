/* tslint:disable:no-unused-variable */
import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DebugElement } from '@angular/core';

import { BookticketsComponent } from './booktickets.component';

describe('BookticketsComponent', () => {
  let component: BookticketsComponent;
  let fixture: ComponentFixture<BookticketsComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ BookticketsComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(BookticketsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

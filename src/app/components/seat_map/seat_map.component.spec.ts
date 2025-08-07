/* tslint:disable:no-unused-variable */
import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DebugElement } from '@angular/core';

import { Seat_mapComponent } from './seat_map.component';

describe('Seat_mapComponent', () => {
  let component: Seat_mapComponent;
  let fixture: ComponentFixture<Seat_mapComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ Seat_mapComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(Seat_mapComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

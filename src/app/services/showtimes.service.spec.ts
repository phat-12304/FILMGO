/* tslint:disable:no-unused-variable */

import { TestBed, async, inject } from '@angular/core/testing';
import { ShowtimesService } from './showtimes.service';

describe('Service: Showtimes', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ShowtimesService]
    });
  });

  it('should ...', inject([ShowtimesService], (service: ShowtimesService) => {
    expect(service).toBeTruthy();
  }));
});

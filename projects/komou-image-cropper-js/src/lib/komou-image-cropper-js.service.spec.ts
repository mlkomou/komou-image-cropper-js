import { TestBed } from '@angular/core/testing';

import { KomouImageCropperJsService } from './komou-image-cropper-js.service';

describe('KomouImageCropperJsService', () => {
  let service: KomouImageCropperJsService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(KomouImageCropperJsService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

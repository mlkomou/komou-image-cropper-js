import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KomouImageCropperComponent } from './komou-image-cropper.component';

describe('KomouImageCropperComponent', () => {
  let component: KomouImageCropperComponent;
  let fixture: ComponentFixture<KomouImageCropperComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [KomouImageCropperComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(KomouImageCropperComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

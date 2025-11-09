import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KomouImageCropperJsComponent } from './komou-image-cropper-js.component';

describe('KomouImageCropperJsComponent', () => {
  let component: KomouImageCropperJsComponent;
  let fixture: ComponentFixture<KomouImageCropperJsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [KomouImageCropperJsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(KomouImageCropperJsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

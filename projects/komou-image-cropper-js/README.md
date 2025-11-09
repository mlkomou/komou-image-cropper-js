# Image cropper for Angular

## Installation

```
npm i komou-image-cropper-js --save
```
## In your html file
```
<input type="file" (change)="loadImage($event)" accept="image/*">

<komou-image-cropper
              [IMAGE_EVENT]="imageEvent"
              [aspectRatio]="1"
              [IMAGE_QUALITY]="50"
              [IMAGE_TYPE]="'image/jpeg'"
              (getCroppedEvent)="getCroppedEvent($event)">
</komou-image-cropper>

<div style="text-align: center">
  <img style="height: 200px;" [src]="croppedImageBase64" alt="">
</div>
```

## In your ts file

```
import {KomouImageCropperJsComponent} from 'komou-image-cropper-js';

@Component({
  standalone: true,
  imports: [KomouImageCropperJsComponent]
})
export class YourComponent {

   croppedImageFile: File;
   croppedImageBase64: string;
   imageEvent: any;
    
    constructor() {
    }
    
      loadImage(event: any) {
        this.imageEvent = event;
    }
    
    getCroppedEvent(event: {croppedImageBase64: string, croppedImageFile: File}) {
      this.croppedImageBase64 = event.croppedImageBase64;
      this.croppedImageFile = event.croppedImageFile;
  }
}
```

## Api
<table class="table">
  <thead>
    <tr>
      <th scope="col">Name</th>
      <th scope="col">Type</th>
      <th scope="col">Description</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>IMAGE_EVENT</td>
      <td>Event</td>
      <td>The change event from your file input</td>
    </tr>
    <tr>
      <td>aspectRatio</td>
      <td>number</td>
      <td>The width / height ratio (e.g. 1 for a square, 4 / 3 and 16 / 9</td>
    </tr>
    <tr>
      <td>IMAGE_QUALITY</td>
      <td>number</td>
      <td>This only applies when using jpeg or webp as output format. Entering a number between 0 and 100 will determine the quality of the output image.</td>
    </tr>
  <tr>
      <td>IMAGE_TYPE</td>
      <td>string</td>
      <td>image/png or image/jpeg</td>
    </tr>
  </tbody>
</table>

## Outputs
<table class="table">
  <thead>
    <tr>
      <th scope="col">Name</th>
      <th scope="col">Type</th>
      <th scope="col">Description</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>getCroppedEvent</td>
      <td>ImageCroppedEvent</td>
      <td>Emits an ImageCroppedEvent each time the image is cropped</td>
    </tr>
  </tbody>
</table>

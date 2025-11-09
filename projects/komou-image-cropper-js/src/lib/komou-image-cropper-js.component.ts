import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild
} from '@angular/core';

@Component({
  selector: 'komou-image-cropper',
  imports: [],
  template: `
    <div class="cropper-container">
      <div class="canvas-container">
        <canvas
          #canvas
          (mousedown)="onMouseDown($event)"
          (mousemove)="onMouseMove($event)"
          (mouseup)="onMouseUp()"
          (mouseleave)="onMouseUp()"
          class="crop-canvas"
          style="display: block;"
        ></canvas>
      </div>
    </div>
  `,
  styles: `
    .cropper-container {
      max-width: 800px;
      margin: 0 auto;
      padding: 20px;
    }

    .file-input {
      padding: 8px;
      border: 1px solid #ddd;
      border-radius: 4px;
    }

    .canvas-container {
      border: 1px solid #ddd;
      border-radius: 4px;
      overflow: auto;
      max-width: 100%;
      margin-bottom: 20px;
    }

    .crop-canvas {
      display: block;
      max-width: 100%;
      cursor: default;
    }


    .canvas-container {
      border: 1px solid #ddd;
      border-radius: 4px;
      overflow: auto;
      max-width: 100%;
      max-height: 80vh; /* Limiter la hauteur maximum */
      margin-bottom: 20px;
    }

    .crop-canvas {
      display: block;
      max-width: 100%;
    //max-height: 70vh; /* S'assurer que le canvas n'est pas trop grand */
      cursor: default;
      user-select: none; /* Empêcher la sélection de texte */
      -webkit-user-select: none; /* Pour Safari */
      -moz-user-select: none; /* Pour Firefox */
    }

  `
})
export class KomouImageCropperJsComponent implements OnChanges, AfterViewInit {


  @ViewChild('canvas', { static: false })
  canvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('imageInput', { static: false }) imageInput!: ElementRef;

  private ctx!: CanvasRenderingContext2D;
  image = new Image();

  // État du crop
  cropX = 100;
  cropY = 100;
  cropWidth = 200;
  cropHeight = 200;
  private minCropSize = 20;

  // Interaction
  private isDragging = false;
  private isResizing = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private startCropX = 0;
  private startCropY = 0;
  private startCropWidth = 0;
  private startCropHeight = 0;
  private resizeDirection: string = '';

  // Contrôles de ratio
  maintainAspectRatio = false;
  @Input({required: false}) aspectRatio = 0; // 1, 4/3, 16/9

  @Input({required: false}) IMAGE_QUALITY: number = 100; // Constante qualité entre 0-100
  @Input({required: false}) IMAGE_TYPE: 'image/jpeg' | 'image/png' = 'image/jpeg'; // Constante type: 'image/jpeg' ou 'image/png'
  private lastCropState: string = '';
  @Input({required: true}) IMAGE_EVENT: any;
  @Output()  getCroppedEvent = new EventEmitter<any>();

  ngAfterViewInit() {
    this.ctx = this.canvas.nativeElement.getContext('2d')!;
    if (this.aspectRatio && this.aspectRatio > 0) {
      this.setAspectRatio(this.aspectRatio);
    } else {
      this.setFreeRatio();
    }

    if (this.IMAGE_EVENT) {
      this.loadImage(this.IMAGE_EVENT);
    }
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['IMAGE_EVENT']) {
      console.log('IMAGE_EVENT changé :', this.IMAGE_EVENT);

      // Traite ou recharge ce que tu veux ici
      if (this.IMAGE_EVENT) {
        this.loadImage(this.IMAGE_EVENT);
      }
    }
  }

  loadImage(event: any) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.image.src = e.target.result;
        this.image.onload = () => {
          this.initializeCropArea();
          this.drawCanvas();
        };
      };
      reader.readAsDataURL(file);
    }
  }

  initializeCropArea() {
    // Initialiser le cadre de crop au centre de l'image
    const size = Math.min(this.image.width, this.image.height) * 0.6;
    this.cropWidth = size;
    this.cropHeight =
      this.maintainAspectRatio && this.aspectRatio > 0
        ? size / this.aspectRatio
        : size;
    this.cropX = (this.image.width - this.cropWidth) / 2;
    this.cropY = (this.image.height - this.cropHeight) / 2;
  }

  drawCanvas() {
    if (!this.image.src) return;

    const canvas = this.canvas.nativeElement;

    // Ajuster la taille du canvas avec la qualité (pour JPEG)
    if (this.IMAGE_TYPE === 'image/jpeg') {
      // Réduire la résolution selon la qualité pour les performances
      const qualityScale = 0.5 + (this.IMAGE_QUALITY / 100) * 0.5; // 0.5 à 1.0
      canvas.width = this.image.width * qualityScale;
      canvas.height = this.image.height * qualityScale;
    } else {
      // PNG garde la résolution maximale
      canvas.width = this.image.width;
      canvas.height = this.image.height;
    }

    // Appliquer des paramètres de qualité au contexte
    this.applyQualitySettings();

    // Dessiner l'image complète
    this.ctx.drawImage(this.image, 0, 0, canvas.width, canvas.height);

    // Dessiner la superposition sombre
    this.drawOverlay();

    // Dessiner le cadre de crop
    this.drawCropArea();

    // Dessiner les poignées de redimensionnement
    this.drawResizeHandles();
  }

  // Nouvelle méthode pour appliquer les paramètres de qualité
  private applyQualitySettings() {
    if (this.IMAGE_TYPE === 'image/jpeg') {
      // Pour JPEG, on peut ajuster certains paramètres de rendu
      this.ctx.imageSmoothingQuality = this.getSmoothingQuality();
      this.ctx.imageSmoothingEnabled = true;
    } else {
      // Pour PNG, qualité maximale
      this.ctx.imageSmoothingQuality = 'high';
      this.ctx.imageSmoothingEnabled = true;
    }
  }

  // Convertir la qualité numérique en paramètre de lissage
  private getSmoothingQuality(): any {
    if (this.IMAGE_QUALITY >= 90) return 'high';
    if (this.IMAGE_QUALITY >= 70) return 'medium';
    return 'low';
  }

  drawOverlay() {
    const canvas = this.canvas.nativeElement;

    // Superposition sombre sur toute l'image
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    this.ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Effacer la zone de crop pour montrer l'image originale
    this.ctx.clearRect(this.cropX, this.cropY, this.cropWidth, this.cropHeight);

    // Redessiner l'image dans la zone de crop (pour avoir les bonnes couleurs)
    this.ctx.drawImage(
      this.image,
      this.cropX,
      this.cropY,
      this.cropWidth,
      this.cropHeight,
      this.cropX,
      this.cropY,
      this.cropWidth,
      this.cropHeight
    );
  }

  drawCropArea() {
    // Cadre principal
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([]);
    this.ctx.strokeRect(
      this.cropX,
      this.cropY,
      this.cropWidth,
      this.cropHeight
    );

    // Lignes de guide
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    this.ctx.lineWidth = 1;

    // Ligne verticale du milieu
    this.ctx.beginPath();
    this.ctx.moveTo(this.cropX + this.cropWidth / 2, this.cropY);
    this.ctx.lineTo(
      this.cropX + this.cropWidth / 2,
      this.cropY + this.cropHeight
    );
    this.ctx.stroke();

    // Ligne horizontale du milieu
    this.ctx.beginPath();
    this.ctx.moveTo(this.cropX, this.cropY + this.cropHeight / 2);
    this.ctx.lineTo(
      this.cropX + this.cropWidth,
      this.cropY + this.cropHeight / 2
    );
    this.ctx.stroke();
  }

  drawResizeHandles() {
    const handleSize = 8;
    const halfHandle = handleSize / 2;

    this.ctx.fillStyle = '#ffffff';
    this.ctx.strokeStyle = '#000000';
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([]);

    // Coins
    const handles = [
      { x: this.cropX - halfHandle, y: this.cropY - halfHandle, dir: 'nw' },
      {
        x: this.cropX + this.cropWidth - halfHandle,
        y: this.cropY - halfHandle,
        dir: 'ne'
      },
      {
        x: this.cropX - halfHandle,
        y: this.cropY + this.cropHeight - halfHandle,
        dir: 'sw'
      },
      {
        x: this.cropX + this.cropWidth - halfHandle,
        y: this.cropY + this.cropHeight - halfHandle,
        dir: 'se'
      }
    ];

    // Côtés
    handles.push(
      {
        x: this.cropX + this.cropWidth / 2 - halfHandle,
        y: this.cropY - halfHandle,
        dir: 'n'
      },
      {
        x: this.cropX + this.cropWidth - halfHandle,
        y: this.cropY + this.cropHeight / 2 - halfHandle,
        dir: 'e'
      },
      {
        x: this.cropX + this.cropWidth / 2 - halfHandle,
        y: this.cropY + this.cropHeight - halfHandle,
        dir: 's'
      },
      {
        x: this.cropX - halfHandle,
        y: this.cropY + this.cropHeight / 2 - halfHandle,
        dir: 'w'
      }
    );

    handles.forEach((handle) => {
      this.ctx.fillRect(handle.x, handle.y, handleSize, handleSize);
      this.ctx.strokeRect(handle.x, handle.y, handleSize, handleSize);
    });
  }

  getResizeDirection(x: number, y: number): string {
    const handleSize = 12;
    const halfHandle = handleSize / 2;

    const handles = [
      { x: this.cropX - halfHandle, y: this.cropY - halfHandle, dir: 'nw' },
      {
        x: this.cropX + this.cropWidth - halfHandle,
        y: this.cropY - halfHandle,
        dir: 'ne'
      },
      {
        x: this.cropX - halfHandle,
        y: this.cropY + this.cropHeight - halfHandle,
        dir: 'sw'
      },
      {
        x: this.cropX + this.cropWidth - halfHandle,
        y: this.cropY + this.cropHeight - halfHandle,
        dir: 'se'
      },
      {
        x: this.cropX + this.cropWidth / 2 - halfHandle,
        y: this.cropY - halfHandle,
        dir: 'n'
      },
      {
        x: this.cropX + this.cropWidth - halfHandle,
        y: this.cropY + this.cropHeight / 2 - halfHandle,
        dir: 'e'
      },
      {
        x: this.cropX + this.cropWidth / 2 - halfHandle,
        y: this.cropY + this.cropHeight - halfHandle,
        dir: 's'
      },
      {
        x: this.cropX - halfHandle,
        y: this.cropY + this.cropHeight / 2 - halfHandle,
        dir: 'w'
      }
    ];

    for (const handle of handles) {
      if (
        x >= handle.x &&
        x <= handle.x + handleSize &&
        y >= handle.y &&
        y <= handle.y + handleSize
      ) {
        return handle.dir;
      }
    }

    // Si dans le cadre mais pas sur une poignée = déplacement
    if (
      x >= this.cropX &&
      x <= this.cropX + this.cropWidth &&
      y >= this.cropY &&
      y <= this.cropY + this.cropHeight
    ) {
      return 'move';
    }

    return '';
  }

  onMouseDown(event: MouseEvent) {
    if (!this.image.src) return;

    const rect = this.canvas.nativeElement.getBoundingClientRect();
    const scaleX = this.canvas.nativeElement.width / rect.width;
    const scaleY = this.canvas.nativeElement.height / rect.height;

    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;

    this.resizeDirection = this.getResizeDirection(x, y);

    if (this.resizeDirection) {
      this.isDragging = this.resizeDirection === 'move';
      this.isResizing = this.resizeDirection !== 'move';

      this.dragStartX = x;
      this.dragStartY = y;
      this.startCropX = this.cropX;
      this.startCropY = this.cropY;
      this.startCropWidth = this.cropWidth;
      this.startCropHeight = this.cropHeight;

      event.preventDefault(); // Empêcher la sélection de texte
    }
  }

  onMouseMove(event: MouseEvent) {
    if (!this.image.src) return;

    const rect = this.canvas.nativeElement.getBoundingClientRect();
    const scaleX = this.canvas.nativeElement.width / rect.width;
    const scaleY = this.canvas.nativeElement.height / rect.height;

    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;

    this.updateCursor(x, y);

    if (!this.isDragging && !this.isResizing) {
      return;
    }

    const dx = x - this.dragStartX;
    const dy = y - this.dragStartY;

    if (this.isDragging) {
      this.cropX = this.startCropX + dx;
      this.cropY = this.startCropY + dy;
      this.constrainCropToBounds();
    } else if (this.isResizing) {
      this.resizeCrop(dx, dy);
    }

    this.drawCanvas();

    // 🔥 Déclencher l'auto-crop à chaque mouvement
    this.updateCropAndProcess();
  }

  resizeCrop(dx: number, dy: number) {
    switch (this.resizeDirection) {
      case 'e':
        this.cropWidth = Math.max(this.minCropSize, this.startCropWidth + dx);
        break;
      case 'w':
        const newWidthW = Math.max(this.minCropSize, this.startCropWidth - dx);
        this.cropX = this.startCropX + (this.startCropWidth - newWidthW);
        this.cropWidth = newWidthW;
        break;
      case 's':
        this.cropHeight = Math.max(this.minCropSize, this.startCropHeight + dy);
        break;
      case 'n':
        const newHeightN = Math.max(
          this.minCropSize,
          this.startCropHeight - dy
        );
        this.cropY = this.startCropY + (this.startCropHeight - newHeightN);
        this.cropHeight = newHeightN;
        break;
      case 'se':
        this.cropWidth = Math.max(this.minCropSize, this.startCropWidth + dx);
        this.cropHeight = Math.max(this.minCropSize, this.startCropHeight + dy);
        break;
      case 'sw':
        const newWidthSW = Math.max(this.minCropSize, this.startCropWidth - dx);
        this.cropX = this.startCropX + (this.startCropWidth - newWidthSW);
        this.cropWidth = newWidthSW;
        this.cropHeight = Math.max(this.minCropSize, this.startCropHeight + dy);
        break;
      case 'ne':
        this.cropWidth = Math.max(this.minCropSize, this.startCropWidth + dx);
        const newHeightNE = Math.max(
          this.minCropSize,
          this.startCropHeight - dy
        );
        this.cropY = this.startCropY + (this.startCropHeight - newHeightNE);
        this.cropHeight = newHeightNE;
        break;
      case 'nw':
        const newWidthNW = Math.max(this.minCropSize, this.startCropWidth - dx);
        this.cropX = this.startCropX + (this.startCropWidth - newWidthNW);
        this.cropWidth = newWidthNW;
        const newHeightNW = Math.max(
          this.minCropSize,
          this.startCropHeight - dy
        );
        this.cropY = this.startCropY + (this.startCropHeight - newHeightNW);
        this.cropHeight = newHeightNW;
        break;
    }

    // Maintenir le ratio d'aspect si activé
    if (this.maintainAspectRatio && this.aspectRatio > 0) {
      this.maintainAspectRatioDuringResize();
    }

    // Assurer que le cadre reste dans les limites
    this.constrainCropToBounds();
  }

  maintainAspectRatioDuringResize() {
    switch (this.resizeDirection) {
      case 'e':
      case 'w':
        this.cropHeight = this.cropWidth / this.aspectRatio;
        break;
      case 'n':
      case 's':
        this.cropWidth = this.cropHeight * this.aspectRatio;
        break;
      case 'se':
      case 'nw':
        this.cropHeight = this.cropWidth / this.aspectRatio;
        break;
      case 'sw':
      case 'ne':
        this.cropWidth = this.cropHeight * this.aspectRatio;
        break;
    }
  }

  constrainCropToBounds() {
    const canvas = this.canvas.nativeElement;

    // Pour le déplacement seulement
    if (this.isDragging) {
      this.cropX = Math.max(
        0,
        Math.min(this.cropX, canvas.width - this.cropWidth)
      );
      this.cropY = Math.max(
        0,
        Math.min(this.cropY, canvas.height - this.cropHeight)
      );
      return;
    }

    // Pour le redimensionnement
    if (this.isResizing) {
      // Gauche
      if (this.cropX < 0) {
        if (this.resizeDirection.includes('w')) {
          this.cropWidth += this.cropX;
        }
        this.cropX = 0;
      }

      // Haut
      if (this.cropY < 0) {
        if (this.resizeDirection.includes('n')) {
          this.cropHeight += this.cropY;
        }
        this.cropY = 0;
      }

      // Droite
      if (this.cropX + this.cropWidth > canvas.width) {
        if (this.resizeDirection.includes('e')) {
          this.cropWidth = canvas.width - this.cropX;
        }
      }

      // Bas
      if (this.cropY + this.cropHeight > canvas.height) {
        if (this.resizeDirection.includes('s')) {
          this.cropHeight = canvas.height - this.cropY;
        }
      }
    }

    // Taille minimale
    this.cropWidth = Math.max(this.minCropSize, this.cropWidth);
    this.cropHeight = Math.max(this.minCropSize, this.cropHeight);
  }

  updateCursor(x: number, y: number) {
    const direction = this.getResizeDirection(x, y);
    const canvas = this.canvas.nativeElement;

    switch (direction) {
      case 'nw':
      case 'se':
        canvas.style.cursor = 'nwse-resize';
        break;
      case 'ne':
      case 'sw':
        canvas.style.cursor = 'nesw-resize';
        break;
      case 'n':
      case 's':
        canvas.style.cursor = 'ns-resize';
        break;
      case 'e':
      case 'w':
        canvas.style.cursor = 'ew-resize';
        break;
      case 'move':
        canvas.style.cursor = 'move';
        break;
      default:
        canvas.style.cursor = 'default';
    }
  }

  private updateCropAndProcess() {
    // Vérifier si l'état a changé
    const currentState = `${this.cropX}-${this.cropY}-${this.cropWidth}-${this.cropHeight}`;

    if (currentState !== this.lastCropState) {
      this.lastCropState = currentState;
      this.autoCropImage();
    }
  }

  // Méthode pour le crop automatique (débounced)
  private autoCropImage() {
    // Utiliser un debounce pour éviter trop d'appels
    clearTimeout((this as any).autoCropTimeout);
    (this as any).autoCropTimeout = setTimeout(() => {
      this.cropImage().then(() => {
        console.log('Auto-crop effectué');
      });
    }, 300); // Délai de 300ms
  }

  onMouseUp() {
    this.isDragging = false;
    this.isResizing = false;
    this.resizeDirection = '';

    // 🔥 Déclencher un dernier crop à la fin du mouvement
    this.autoCropImage();
  }

  croppedImageFile: File | null = null;

  async cropImage() {
    if (!this.image.src) return;

    const croppedCanvas = document.createElement('canvas');
    const croppedCtx = croppedCanvas.getContext('2d')!;

    // Appliquer les mêmes paramètres de qualité au canvas de crop
    croppedCanvas.width = this.cropWidth;
    croppedCanvas.height = this.cropHeight;

    // Appliquer la qualité au contexte de crop
    if (this.IMAGE_TYPE === 'image/jpeg') {
      croppedCtx.imageSmoothingQuality = this.getSmoothingQuality();
      croppedCtx.imageSmoothingEnabled = true;
    }

    // Calculer le facteur de qualité pour toBlob
    const quality =
      this.IMAGE_TYPE === 'image/jpeg'
        ? Math.max(0, Math.min(100, this.IMAGE_QUALITY)) / 100
        : undefined;

    // Dessiner avec la qualité appliquée
    croppedCtx.drawImage(
      this.image,
      this.cropX,
      this.cropY,
      this.cropWidth,
      this.cropHeight,
      0,
      0,
      this.cropWidth,
      this.cropHeight
    );

    return new Promise<void>((resolve) => {
      croppedCanvas.toBlob(
        (blob) => {
          if (blob) {
            const fileExtension =
              this.IMAGE_TYPE === 'image/jpeg' ? 'jpg' : 'png';

            this.croppedImageFile = new File(
              [blob],
              `image-rognée.${fileExtension}`,
              {
                type: this.IMAGE_TYPE,
                lastModified: Date.now()
              }
            );

            this.getCroppedImage(this.croppedImageFile, croppedCanvas.toDataURL());

          }
          resolve();
        },
        this.IMAGE_TYPE,
        quality
      );
    });
  }

  getCroppedImage(croppedImageFile: File, croppedImageBase64: string) {
    this.getCroppedEvent.emit({
      croppedImageFile: croppedImageFile,
      croppedImageBase64: croppedImageBase64
    });
  }

  setAspectRatio(ratio: number) {
    this.aspectRatio = ratio;
    this.maintainAspectRatio = ratio > 0;

    if (this.image.src && this.maintainAspectRatio) {
      this.cropHeight = this.cropWidth / this.aspectRatio;
      this.constrainCropToBounds();
      this.drawCanvas();

      // 🔥 Auto-crop après changement de ratio
      this.autoCropImage();
    }
  }

  // CORRECTION : Méthode pour l'option libre
  setFreeRatio() {
    this.maintainAspectRatio = false;
    this.aspectRatio = 0;

    if (this.image.src) {
      this.drawCanvas();

      // 🔥 Auto-crop après passage en mode libre
      this.autoCropImage();
    }
  }
}

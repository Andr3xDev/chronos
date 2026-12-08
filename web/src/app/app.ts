import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastRegion } from './ui/toast/toast-region';

@Component({
  imports: [RouterOutlet, ToastRegion],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {}

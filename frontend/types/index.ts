/**
 * Импорт стандартных пропсов для SVG-элементов из React.
 */
import { SVGProps } from "react";

/**
 * Тип для пропсов SVG-иконок.
 * Расширяет стандартные SVGProps для SVGSVGElement,
 * добавляет опциональное свойство size для задания размера иконки.
 */
export type IconSvgProps = SVGProps<SVGSVGElement> & {
  /**
   * Размер иконки (опционально).
   */
  size?: number;
};

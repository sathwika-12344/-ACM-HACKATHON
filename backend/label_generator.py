from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
import os


def generate_label(data, output_path=None):
    """Generates a simple PDF nutrition label.

    Args:
        data (dict): expected keys: calories, protein, fat, carbs and optional `title` and `ingredients` list.
        output_path (str): optional path to write the PDF. If omitted, 'nutrition_label.pdf' in cwd is used.
    Returns:
        str: path to generated PDF file.
    """
    if output_path is None:
        output_path = os.path.join(os.getcwd(), 'nutrition_label.pdf')

    c = canvas.Canvas(output_path, pagesize=letter)
    width, height = letter

    # Draw frame
    margin = 30
    c.setLineWidth(1.2)
    c.rect(margin, height - margin - 320, width - margin * 2, 320)

    # Title
    c.setFont('Helvetica-Bold', 20)
    c.drawCentredString(width / 2, height - margin - 40, data.get('title', 'Nutrition Facts'))

    # Basic fields
    c.setFont('Helvetica-Bold', 12)
    y = height - margin - 80
    spacing = 22

    def row(label, value):
        nonlocal y
        c.setFont('Helvetica-Bold', 11)
        c.drawString(margin + 20, y, label)
        c.setFont('Helvetica', 11)
        c.drawRightString(width - margin - 20, y, str(value))
        y -= spacing

    calories = data.get('calories', 0)
    protein = data.get('protein', 0)
    fat = data.get('fat', 0)
    carbs = data.get('carbs', 0)

    row('Calories (kcal)', f"{calories}")
    row('Total Fat (g)', f"{fat}")
    row('Carbohydrates (g)', f"{carbs}")
    row('Protein (g)', f"{protein}")

    # Optional ingredients list
    ingredients = data.get('ingredients') or []
    if ingredients:
        y -= 8
        c.setFont('Helvetica-Bold', 12)
        c.drawString(margin + 20, y, 'Ingredients:')
        y -= spacing
        c.setFont('Helvetica', 10)
        for ing in ingredients:
            if y < margin + 40:
                c.showPage()
                y = height - margin - 40
            c.drawString(margin + 24, y, f"- {ing}")
            y -= 16

    # Footer timestamp
    c.setFont('Helvetica', 8)
    c.drawRightString(width - margin - 20, margin + 12, f"Generated: {__import__('datetime').datetime.utcnow().isoformat()} UTC")

    c.save()
    return output_path
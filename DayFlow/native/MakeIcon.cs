using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;

static class MakeIcon
{
    static void Main(string[] args)
    {
        var sizes = new[] { 16, 24, 32, 48, 64, 128, 256 };
        using (var output = new BinaryWriter(File.Create(args[0])))
        {
            output.Write((short)0);
            output.Write((short)1);
            output.Write((short)sizes.Length);
            var offset = 6 + sizes.Length * 16;
            var images = new byte[sizes.Length][];
            for (var index = 0; index < sizes.Length; index++)
            {
                var size = sizes[index];
                images[index] = Render(size);
                output.Write((byte)(size == 256 ? 0 : size));
                output.Write((byte)(size == 256 ? 0 : size));
                output.Write((short)0);
                output.Write((short)1);
                output.Write((short)32);
                output.Write(images[index].Length);
                output.Write(offset);
                offset += images[index].Length;
            }
            foreach (var image in images) output.Write(image);
        }
    }

    static byte[] Render(int size)
    {
        using (var image = new Bitmap(size, size, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(image))
        using (var rounded = new GraphicsPath())
        using (var back = new SolidBrush(Color.FromArgb(209, 248, 121)))
        using (var ink = new Pen(Color.FromArgb(21, 31, 15), 1.95f))
        using (var stream = new MemoryStream())
        {
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.ScaleTransform(size / 38f, size / 38f);
            rounded.AddArc(1, 1, 23, 23, 180, 90);
            rounded.AddArc(14, 1, 23, 23, 270, 90);
            rounded.AddArc(14, 14, 23, 23, 0, 90);
            rounded.AddArc(1, 14, 23, 23, 90, 90);
            rounded.CloseFigure();
            g.FillPath(back, rounded);
            ink.StartCap = ink.EndCap = LineCap.Round;
            g.DrawBeziers(ink, new[] { new PointF(9, 23.5f), new PointF(14, 23.5f), new PointF(15, 14.5f), new PointF(20, 14.5f), new PointF(23, 14.5f), new PointF(24, 19.2f), new PointF(28, 19.2f) });
            g.DrawBeziers(ink, new[] { new PointF(10, 28), new PointF(16, 28), new PointF(17, 19.2f), new PointF(21.3f, 19.2f), new PointF(23, 19.2f), new PointF(25, 22), new PointF(27, 22) });
            g.DrawBeziers(ink, new[] { new PointF(11, 18.5f), new PointF(14.6f, 18.5f), new PointF(15.5f, 10.1f), new PointF(20.3f, 10.1f), new PointF(24.2f, 10.1f), new PointF(25.6f, 15.2f), new PointF(29, 15.2f) });
            image.Save(stream, ImageFormat.Png);
            return stream.ToArray();
        }
    }
}

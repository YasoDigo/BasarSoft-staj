using BasarStaj.Dto;
using BasarStaj.Entity;
using BasarStaj.Services;
using Microsoft.AspNetCore.Cors;
using Microsoft.AspNetCore.Mvc;
using System.Text.RegularExpressions;

namespace BasarStaj.Controllers
{
    [ApiController]
    [Route("api/[controller]/[action]")]
    public class PointController : ControllerBase
    {
        private readonly IPointService _pointServices;

        public PointController(IPointService pointServices)
        {
            _pointServices = pointServices;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var response = await _pointServices.GetAllAsync();
            return Ok(response);
        }

        // SADECE BU YENİ EKLENEN METHOD
        [HttpGet]
        public async Task<IActionResult> Search([FromQuery] string search)
        {
            if (string.IsNullOrWhiteSpace(search))
            {
                return await GetAll(); // Boşsa tümünü getir
            }

            var response = await _pointServices.SearchAsync(search);
            return Ok(response);
        }

        // DİĞER TÜM METODLAR AYNI KALIYOR
        [HttpPost]
        public async Task<IActionResult> Add(PointDto pointDto)
        {
            var response = await _pointServices.AddAsync(pointDto);
            if (response.Success)
            {
                return Created("", response);
            }
            return BadRequest(response);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var response = await _pointServices.GetByIdAsync(id);
            if (response.Success)
            {
                return Ok(response);
            }
            return NotFound(response);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, PointDto pointDto)
        {
            var response = await _pointServices.UpdateAsync(id, pointDto);
            if (response.Success)
            {
                return Ok(response);
            }
            return NotFound(response);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var response = await _pointServices.DeleteAsync(id);
            if (response.Success)
            {
                return Ok(response);
            }
            return NotFound(response);
        }

        [HttpPost]
        public async Task<IActionResult> AddRange(List<PointDto> pointDtos)
        {
            var response = await _pointServices.AddRangeAsync(pointDtos);
            if (response.Success)
            {
                return Created("", response);
            }
            return BadRequest(response);
        }
    }
}
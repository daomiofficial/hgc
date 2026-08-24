package hgc.backend.rest.api;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseBody;

/**
 * Here are defined the endpoints of the API for the testData.
 */

@Controller
public class BananaTimeAPI {

  @RequestMapping("/")
  public @ResponseBody String greeting() {
    return "Hello, World";
  }

}